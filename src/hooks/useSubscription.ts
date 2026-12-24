import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { auth, db, googleProvider, handleFirestoreError, OperationType } from "../firebase";
import {
  evaluateSubscriptionAccess,
  ONE_MONTH_MS,
  ONE_YEAR_MS,
  PaymentEventKind,
  SubscriptionAccessEvaluation,
  SubscriptionPaymentRecord,
  SubscriptionPlanId,
  SubscriptionRecord,
} from "../types/subscription";
import { isEmbeddedWebView } from "../utils/env";
import { runRazorpayCheckout } from "../utils/razorpay";

function sanitizeString(input: string, maxLength: number): string {
  return input.trim().slice(0, maxLength);
}

function generateReference(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function generatePaymentId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `pay_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function formatAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  const rawMsg = err instanceof Error ? err.message : String(err ?? "");
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";

  if (code === "auth/disallowed-useragent" || /disallowed_useragent/i.test(rawMsg)) {
    return "Google सुरक्षा कारणों से सामान्य Android WebView के अंदर Sign-In ब्लॉक करता है। कृपया APK को Chrome Custom Tabs / TWA (PWABuilder) से बनाएं या WebView User-Agent अपडेट करें।";
  }

  switch (code) {
    case "auth/popup-blocked":
      return "ब्राउज़र ने Google Sign-In popup ब्लॉक किया है — हम Redirect login के लिए तैयार हैं, कृपया दोबारा प्रयास करें।";
    case "auth/operation-not-supported-in-this-environment":
    case "auth/web-storage-unsupported":
      return "इस WebView में popup login सपोर्ट नहीं है। कृपया APK को Chrome Custom Tabs / TWA के ज़रिए चलाएं।";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google Sign-In popup बंद हो गया था — कृपया फिर से Continue with Google दबाएं।";
    case "auth/unauthorized-domain":
      return `यह डोमेन (${hostname}) Firebase Auth में authorized नहीं है। कृपया Firebase Console > Authentication > Settings > Authorized domains में जोड़ें।`;
    case "auth/network-request-failed":
      return "नेटवर्क कनेक्शन नहीं मिला — कृपया अपना इंटरनेट चेक करें और फिर से Google Sign-In दबाएं।";
    case "auth/too-many-requests":
      return "बहुत बार प्रयास किया गया — कृपया कुछ सेकंड रुककर फिर से कोशिश करें।";
    default:
      return err instanceof Error
        ? err.message
        : "Google Sign-In पूरा नहीं हो सका। कृपया दोबारा प्रयास करें।";
  }
}

export function useSubscription() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoCancelRunningRef = useRef(false);

  // Tick every 30 seconds so an active Autopay 1-month window or expiry updates live
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Auth readiness gate + complete any pending redirect login (used by WebView APKs)
  useEffect(() => {
    void getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          setAuthError(null);
        }
        try {
          window.sessionStorage.removeItem("mt_google_redirect_pending");
        } catch {}
      })
      .catch((err) => {
        try {
          window.sessionStorage.removeItem("mt_google_redirect_pending");
        } catch {}
        setAuthError(formatAuthErrorMessage(err));
      });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSubscription(null);
        setPayments([]);
        setLoadingSub(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  const loadPaymentHistory = useCallback(async (targetUid: string) => {
    const path = `subscriptions/${targetUid}/payments`;
    try {
      const q = query(
        collection(db, "subscriptions", targetUid, "payments"),
        where("userId", "==", targetUid),
        limit(20)
      );
      const snap = await getDocs(q);
      const list: SubscriptionPaymentRecord[] = snap.docs
        .map((d) => {
          const raw = d.data();
          const ts = raw.createdAt instanceof Timestamp ? raw.createdAt.toMillis() : Date.now();
          return {
            paymentId: String(raw.paymentId || d.id),
            userId: String(raw.userId || targetUid),
            planId: raw.planId as SubscriptionPlanId,
            kind: raw.kind as PaymentEventKind,
            amountInr: Number(raw.amountInr) || 0,
            status: (raw.status as "success" | "failed" | "cancelled") || "success",
            method: String(raw.method || "UPI"),
            reference: String(raw.reference || ""),
            note: String(raw.note || ""),
            createdAtMs: ts,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      setPayments(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  // Subscribe to current user's subscription document once auth is ready
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingSub(true);
    const subPath = `subscriptions/${uid}`;
    const subRef = doc(db, "subscriptions", uid);

    const unsubscribe = onSnapshot(
      subRef,
      (snap) => {
        if (!snap.exists()) {
          setSubscription(null);
        } else {
          const raw = snap.data();
          setSubscription({
            userId: String(raw.userId || uid),
            email: String(raw.email || ""),
            planId: raw.planId as SubscriptionPlanId,
            status: raw.status as SubscriptionRecord["status"],
            amountPaidInr: Number(raw.amountPaidInr) || 0,
            renewalAmountInr: Number(raw.renewalAmountInr) || 0,
            autopayEnabled: Boolean(raw.autopayEnabled),
            autopayStatus: raw.autopayStatus as SubscriptionRecord["autopayStatus"],
            upiId: String(raw.upiId || ""),
            mandateRef: String(raw.mandateRef || ""),
            startedAtMs: Number(raw.startedAtMs) || 0,
            autopayDueAtMs: Number(raw.autopayDueAtMs) || 0,
            expiresAtMs: Number(raw.expiresAtMs) || 0,
            cancelledReason: String(raw.cancelledReason || ""),
          });
        }
        setLoadingSub(false);
      },
      (error) => {
        setLoadingSub(false);
        handleFirestoreError(error, OperationType.GET, subPath);
      }
    );

    void loadPaymentHistory(uid);
    return unsubscribe;
  }, [authReady, uid, loadPaymentHistory]);

  const access: SubscriptionAccessEvaluation = useMemo(
    () => evaluateSubscriptionAccess(subscription, nowMs),
    [subscription, nowMs]
  );

  const persistCancellationOrExpiry = useCallback(
    async (
      currentSub: SubscriptionRecord,
      nextStatus: "autopay_cancelled" | "expired",
      reason: string
    ) => {
      if (!user || !user.uid) return;
      const targetUid = user.uid;
      const subRef = doc(db, "subscriptions", targetUid);
      const paymentId = generatePaymentId();
      const payRef = doc(db, "subscriptions", targetUid, "payments", paymentId);
      const refCode = generateReference(nextStatus === "autopay_cancelled" ? "CANCEL" : "EXP");
      const now = Date.now();

      try {
        const batch = writeBatch(db);
        batch.update(subRef, {
          status: nextStatus,
          autopayEnabled: false,
          autopayStatus: nextStatus === "autopay_cancelled" ? "cancelled" : currentSub.autopayStatus,
          expiresAtMs: Math.min(currentSub.expiresAtMs || now, now),
          cancelledReason: sanitizeString(reason, 200),
          updatedAt: serverTimestamp(),
        });

        batch.set(payRef, {
          paymentId,
          userId: targetUid,
          planId: currentSub.planId,
          kind: "autopay_cancelled",
          amountInr: 0,
          status: "cancelled",
          method: currentSub.planId === "autopay_1_699" ? "UPI Autopay" : "Subscription",
          reference: refCode,
          note: sanitizeString(reason, 200),
          createdAt: serverTimestamp(),
        });

        await batch.commit();
        await loadPaymentHistory(targetUid);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${targetUid}`);
      }
    },
    [user, loadPaymentHistory]
  );

  // Automatically persist Autopay cancellation or plan expiration when 1-month window elapses (outside onSnapshot)
  useEffect(() => {
    if (!authReady || !user || !subscription) return;
    if (!access.needsAutoCancelPersist || autoCancelRunningRef.current) return;

    autoCancelRunningRef.current = true;
    const nextStatus =
      access.effectiveStatus === "autopay_cancelled" ? "autopay_cancelled" : "expired";
    void persistCancellationOrExpiry(subscription, nextStatus, access.reason).finally(() => {
      autoCancelRunningRef.current = false;
    });
  }, [authReady, user, subscription, access, persistCancellationOrExpiry]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setProcessingAction(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code || "")
          : "";
      const shouldFallbackToRedirect =
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment" ||
        code === "auth/web-storage-unsupported" ||
        (isEmbeddedWebView() && code === "auth/cancelled-popup-request");

      let alreadyTriedRedirect = false;
      try {
        alreadyTriedRedirect =
          window.sessionStorage.getItem("mt_google_redirect_pending") === "1";
      } catch {}

      if (shouldFallbackToRedirect && !alreadyTriedRedirect) {
        try {
          window.sessionStorage.setItem("mt_google_redirect_pending", "1");
        } catch {}
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectErr) {
          try {
            window.sessionStorage.removeItem("mt_google_redirect_pending");
          } catch {}
          setAuthError(formatAuthErrorMessage(redirectErr));
          throw redirectErr;
        }
      }

      setAuthError(formatAuthErrorMessage(err));
      throw err;
    } finally {
      setProcessingAction(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      localStorage.removeItem("testbox_verified_phone_v1");
    } catch {}
    await signOut(auth);
    setUser(null);
    setSubscription(null);
    setPayments([]);
  }, []);

  const activatePlan = useCallback(
    async (params: {
      planId: SubscriptionPlanId;
      paymentMethod: "UPI" | "Card" | "UPI Autopay";
      upiId?: string;
    }) => {
      if (!user || !user.uid) {
        throw new Error("Please sign in with Google on the first page before subscribing.");
      }
      setProcessingAction(true);
      setAuthError(null);

      const targetUid = user.uid;
      const safeEmail = sanitizeString(user.email || "", 160);
      const safeUpi = sanitizeString(params.upiId || "", 100);

      if (params.planId === "autopay_1_699" && (safeUpi.length < 3 || !safeUpi.includes("@"))) {
        setProcessingAction(false);
        throw new Error("Please enter a valid UPI ID (e.g. name@okaxis) for ₹1 UPI Autopay.");
      }

      try {
        const idToken = await user.getIdToken();
        const verifiedPayment = await runRazorpayCheckout({
          idToken,
          purpose: params.planId,
          customerName: user.displayName || "Student",
          customerEmail: safeEmail,
          upiId: safeUpi,
        });

        const now = Date.now();
        const verifiedRef =
          verifiedPayment.paymentId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) ||
          generateReference("RZP");
        const verifiedMethod = sanitizeString(
          verifiedPayment.methodLabel || params.paymentMethod || "Razorpay",
          40
        );
        const finalUpi = sanitizeString(verifiedPayment.vpa || safeUpi, 100);

        let status: SubscriptionRecord["status"] = "active";
        let amountPaidInr = 51;
        let renewalAmountInr = 51;
        let autopayEnabled = false;
        let autopayStatus: SubscriptionRecord["autopayStatus"] = "none";
        let autopayDueAtMs = 0;
        let expiresAtMs = now + ONE_MONTH_MS;
        let paymentKind: PaymentEventKind = "monthly_payment";
        let paymentNote = `Monthly Pass (₹51 / 30 days) via Razorpay (${verifiedRef})`;

        if (params.planId === "yearly_599") {
          status = "active";
          amountPaidInr = 599;
          renewalAmountInr = 599;
          autopayEnabled = false;
          autopayStatus = "none";
          autopayDueAtMs = 0;
          expiresAtMs = now + ONE_YEAR_MS;
          paymentKind = "yearly_payment";
          paymentNote = `Yearly Pass (₹599 / 365 days) via Razorpay (${verifiedRef})`;
        } else if (params.planId === "autopay_1_699") {
          status = "autopay_trial";
          amountPaidInr = 1;
          renewalAmountInr = 699;
          autopayEnabled = true;
          autopayStatus = "pending_1m";
          autopayDueAtMs = now + ONE_MONTH_MS;
          expiresAtMs = now + ONE_MONTH_MS;
          paymentKind = "autopay_setup_1";
          paymentNote = `₹1 Razorpay Autopay setup (${verifiedRef}) · ₹699 due within 1 month`;
        }

        const subRef = doc(db, "subscriptions", targetUid);
        const paymentId = generatePaymentId();
        const payRef = doc(db, "subscriptions", targetUid, "payments", paymentId);

        const batch = writeBatch(db);
        const subPayload = {
          userId: targetUid,
          email: safeEmail,
          planId: params.planId,
          status,
          amountPaidInr,
          renewalAmountInr,
          autopayEnabled,
          autopayStatus,
          upiId: finalUpi,
          mandateRef: verifiedRef,
          startedAtMs: now,
          autopayDueAtMs,
          expiresAtMs,
          cancelledReason: "",
          updatedAt: serverTimestamp(),
        };

        if (subscription) {
          batch.update(subRef, subPayload);
        } else {
          batch.set(subRef, {
            ...subPayload,
            createdAt: serverTimestamp(),
          });
        }

        batch.set(payRef, {
          paymentId,
          userId: targetUid,
          planId: params.planId,
          kind: paymentKind,
          amountInr: amountPaidInr,
          status: "success",
          method: verifiedMethod,
          reference: verifiedRef,
          note: sanitizeString(paymentNote, 200),
          createdAt: serverTimestamp(),
        });

        await batch.commit();
        setNowMs(Date.now());
        await loadPaymentHistory(targetUid);
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          String((error as { code?: unknown }).code || "").startsWith("permission")
        ) {
          handleFirestoreError(
            error,
            subscription ? OperationType.UPDATE : OperationType.CREATE,
            `subscriptions/${targetUid}`
          );
        }
        throw error;
      } finally {
        setProcessingAction(false);
      }
    },
    [user, subscription, loadPaymentHistory]
  );

  const completeAutopayYearlyPayment = useCallback(async () => {
    if (!user || !user.uid || !subscription || subscription.status !== "autopay_trial") {
      return;
    }
    setProcessingAction(true);
    const targetUid = user.uid;

    try {
      const idToken = await user.getIdToken();
      const verifiedPayment = await runRazorpayCheckout({
        idToken,
        purpose: "autopay_settle_699",
        customerName: user.displayName || "Student",
        customerEmail: user.email || "",
        upiId: subscription.upiId,
      });

      const verifiedRef =
        verifiedPayment.paymentId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) ||
        generateReference("RZP699");
      const verifiedMethod = sanitizeString(verifiedPayment.methodLabel || "Razorpay UPI", 40);

      const subRef = doc(db, "subscriptions", targetUid);
      const paymentId = generatePaymentId();
      const payRef = doc(db, "subscriptions", targetUid, "payments", paymentId);
      const newExpiry = (subscription.startedAtMs || Date.now()) + ONE_YEAR_MS;

      const batch = writeBatch(db);
      batch.update(subRef, {
        status: "active",
        amountPaidInr: 700,
        renewalAmountInr: 699,
        autopayStatus: "paid",
        expiresAtMs: newExpiry,
        cancelledReason: "",
        updatedAt: serverTimestamp(),
      });

      batch.set(payRef, {
        paymentId,
        userId: targetUid,
        planId: "autopay_1_699",
        kind: "autopay_yearly_699",
        amountInr: 699,
        status: "success",
        method: verifiedMethod,
        reference: verifiedRef,
        note: sanitizeString(
          `₹699 Yearly Autopay completed via Razorpay (${verifiedRef}) · 365 days active`,
          200
        ),
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      setNowMs(Date.now());
      await loadPaymentHistory(targetUid);
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        String((error as { code?: unknown }).code || "").startsWith("permission")
      ) {
        handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${targetUid}`);
      }
      throw error;
    } finally {
      setProcessingAction(false);
    }
  }, [user, subscription, loadPaymentHistory]);

  const cancelAutopayMissedPayment = useCallback(
    async (
      reason = "1 महीने के अंदर ₹699 ऑटोपे पेमेंट पूरा नहीं हुआ — आपका Autopay कैंसिल कर दिया गया है। टेस्ट शुरू करने के लिए कृपया दोबारा प्लान चुनें।"
    ) => {
      if (!user || !subscription) return;
      setProcessingAction(true);
      try {
        await persistCancellationOrExpiry(subscription, "autopay_cancelled", reason);
        setNowMs(Date.now());
      } finally {
        setProcessingAction(false);
      }
    },
    [user, subscription, persistCancellationOrExpiry]
  );

  // Synchronous + live guard called before ANY test button executes
  const checkAccessNow = useCallback((): boolean => {
    const freshNow = Date.now();
    setNowMs(freshNow);
    const evaluation = evaluateSubscriptionAccess(subscription, freshNow);
    if (evaluation.needsAutoCancelPersist && subscription && user && !autoCancelRunningRef.current) {
      autoCancelRunningRef.current = true;
      const nextStatus =
        evaluation.effectiveStatus === "autopay_cancelled" ? "autopay_cancelled" : "expired";
      void persistCancellationOrExpiry(subscription, nextStatus, evaluation.reason).finally(() => {
        autoCancelRunningRef.current = false;
      });
    }
    return evaluation.hasAccess;
  }, [subscription, user, persistCancellationOrExpiry]);

  return {
    authReady,
    user,
    subscription,
    payments,
    access,
    loadingSub,
    processingAction,
    authError,
    signInWithGoogle,
    signOutUser,
    activatePlan,
    completeAutopayYearlyPayment,
    cancelAutopayMissedPayment,
    checkAccessNow,
  };
}
