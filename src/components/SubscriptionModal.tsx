import { User } from "firebase/auth";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CreditCard,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import {
  getPlanById,
  SUBSCRIPTION_PLANS,
  SubscriptionAccessEvaluation,
  SubscriptionPaymentRecord,
  SubscriptionPlanId,
  SubscriptionRecord,
} from "../types/subscription";

interface SubscriptionModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  subscription: SubscriptionRecord | null;
  payments: SubscriptionPaymentRecord[];
  access: SubscriptionAccessEvaluation;
  processing: boolean;
  authError: string | null;
  pendingTestLabel: string | null;
  onClose: () => void;
  onActivatePlan: (params: {
    planId: SubscriptionPlanId;
    paymentMethod: "UPI" | "Card" | "UPI Autopay";
    upiId?: string;
  }) => Promise<void>;
  onCompleteAutopayYearly: () => Promise<void>;
  onCancelAutopayMissed: () => Promise<void>;
  onSubscriptionUnlocked: () => void;
}

function formatDateLabel(ms: number): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function SubscriptionModal({
  open,
  user,
  authReady,
  subscription,
  payments,
  access,
  processing,
  authError,
  pendingTestLabel,
  onClose,
  onActivatePlan,
  onCompleteAutopayYearly,
  onCancelAutopayMissed,
  onSubscriptionUnlocked,
}: SubscriptionModalProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>("yearly_599");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card">("UPI");
  const [upiId, setUpiId] = useState("");
  const [autopayAccepted, setAutopayAccepted] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showPlanPicker, setShowPlanPicker] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    setShowPlanPicker(!access.hasAccess);
    if (subscription?.upiId) {
      setUpiId(subscription.upiId);
    }
  }, [open, access.hasAccess, subscription?.upiId]);

  if (!open) return null;

  const selectedPlan = getPlanById(selectedPlanId);
  const activePlan = subscription ? getPlanById(subscription.planId) : null;
  const isAutopaySelected = selectedPlanId === "autopay_1_699";

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    try {
      if (!user) {
        setLocalError("कृपया पहले फर्स्ट पेज पर Google से साइन इन करें।");
        return;
      }

      if (isAutopaySelected) {
        const cleanedUpi = upiId.trim();
        if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(cleanedUpi)) {
          setLocalError(
            "कृपया सही UPI ID दर्ज करें (जैसे student@okaxis या 9876543210@ybl)।"
          );
          return;
        }
        if (!autopayAccepted) {
          setLocalError("कृपया ₹1 Autopay और 1 महीने में ₹699 पेमेंट की शर्त स्वीकार करें।");
          return;
        }
      }

      await onActivatePlan({
        planId: selectedPlanId,
        paymentMethod: isAutopaySelected ? "UPI Autopay" : paymentMethod,
        upiId: isAutopaySelected || paymentMethod === "UPI" ? upiId.trim() : "",
      });

      onSubscriptionUnlocked();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Payment could not be completed. Please try again."
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl my-6 overflow-hidden animate-panel-enter">
        {/* Top Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#F8FAFC]">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#1D4ED8]">
              Mock Test Subscription Pass · All-Exam Unlimited Access
            </p>
            <h2
              id="subscription-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-950 tracking-tight text-balance"
            >
              {access.hasAccess && !showPlanPicker
                ? "Your Active Subscription & Autopay Status"
                : "Unlock Every Test with Mock Test Pass"}
            </h2>
            {pendingTestLabel && !access.hasAccess && (
              <p className="text-sm text-slate-600 flex items-center gap-1.5 pt-0.5">
                <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>
                  आपके 2 फ्री एग्जाम टेस्ट पूरे हो चुके हैं —{" "}
                  <strong className="font-semibold text-slate-900">{pendingTestLabel}</strong> शुरू
                  करने के लिए पहले सब्सक्रिप्शन प्लान चुनें।
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription dialog"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-950 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Account Status Bar (Read-only — Sign-In handled on First Page) */}
          {authReady && user && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span className="text-slate-600 truncate">
                  Account:{" "}
                  <strong className="font-semibold text-slate-950">{user.email}</strong>
                </span>
              </div>
              {access.hasAccess && (
                <button
                  type="button"
                  onClick={() => setShowPlanPicker((prev) => !prev)}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  {showPlanPicker ? "View Active Status" : "Change / Upgrade Plan"}
                </button>
              )}
            </div>
          )}

          {/* Autopay Cancelled / Expired Warning Banner */}
          {!access.hasAccess &&
            (access.effectiveStatus === "autopay_cancelled" ||
              access.effectiveStatus === "expired") && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-red-900">
                    {access.effectiveStatus === "autopay_cancelled"
                      ? "Autopay Cancelled — Tests Locked"
                      : "Subscription Expired — Tests Locked"}
                  </p>
                  <p className="text-red-800 leading-relaxed">
                    {access.effectiveStatus === "autopay_cancelled"
                      ? "1 महीने के अंदर ₹699 ऑटोपे पेमेंट पूरा न होने के कारण आपका Autopay कैंसिल हो गया है। अब सभी टेस्ट लॉक हैं — नीचे से नया सब्सक्रिप्शन प्लान चुनें।"
                      : "आपके सब्सक्रिप्शन की अवधि समाप्त हो गई है। टेस्ट फिर से शुरू करने के लिए नीचे से प्लान चुनें।"}
                  </p>
                </div>
              </div>
            )}

          {/* MODE A: Active Plan & Autopay Management */}
          {access.hasAccess && !showPlanPicker && subscription && activePlan ? (
            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-[#059669]">
                        {subscription.status === "autopay_trial"
                          ? "Active · ₹1 Autopay 1-Month Window"
                          : "Active Subscription"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Mandate / Ref: {subscription.mandateRef || "—"}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-950">
                      {activePlan.name} ({activePlan.nameHi})
                    </h3>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {access.daysLeft} days left
                    </div>
                    <div className="text-xs text-slate-500">
                      {subscription.status === "autopay_trial"
                        ? `₹699 Autopay due by ${formatDateLabel(subscription.autopayDueAtMs)}`
                        : `Valid until ${formatDateLabel(subscription.expiresAtMs)}`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <div className="text-xs text-slate-500">Amount Paid</div>
                    <div className="font-mono text-lg font-semibold text-slate-950 tabular-nums mt-0.5">
                      ₹{subscription.amountPaidInr}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <div className="text-xs text-slate-500">Autopay Mandate</div>
                    <div className="font-semibold text-slate-950 mt-0.5">
                      {subscription.planId === "autopay_1_699"
                        ? subscription.autopayStatus === "paid"
                          ? "₹699 Yearly Paid"
                          : `Pending ₹699 (${subscription.upiId})`
                        : "One-Time Payment"}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <div className="text-xs text-slate-500">Started On</div>
                    <div className="font-mono text-sm font-semibold text-slate-950 tabular-nums mt-1">
                      {formatDateLabel(subscription.startedAtMs)}
                    </div>
                  </div>
                </div>

                {/* Autopay 1-Month Settlement & Cancellation Controls */}
                {subscription.planId === "autopay_1_699" &&
                  subscription.status === "autopay_trial" && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <CalendarClock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div className="space-y-1 text-sm">
                          <p className="font-semibold text-amber-950">
                            1-Month Autopay Window Active (₹699/year due by{" "}
                            {formatDateLabel(subscription.autopayDueAtMs)})
                          </p>
                          <p className="text-amber-900 leading-relaxed">
                            1 महीने के अंदर ₹699 Autopay पेमेंट पूरा न करने पर आपका Autopay अपने-आप
                            कैंसिल हो जाएगा और सभी टेस्ट बंद हो जाएंगे — फिर दोबारा प्लान लेना होगा।
                          </p>
                        </div>
                      </div>

                      {(localError || authError) && (
                        <div
                          role="alert"
                          className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626] flex items-center gap-2"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{localError || authError}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => {
                            setLocalError(null);
                            void onCompleteAutopayYearly().catch((err) => {
                              setLocalError(
                                err instanceof Error
                                  ? err.message
                                  : "Razorpay payment could not be completed."
                              );
                            });
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {processing ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                          Complete ₹699 via Razorpay
                        </button>

                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => {
                            setLocalError(null);
                            void onCancelAutopayMissed().catch((err) => {
                              setLocalError(
                                err instanceof Error
                                  ? err.message
                                  : "Could not cancel Autopay."
                              );
                            });
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#DC2626] bg-white hover:bg-red-50 border border-red-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          1-Month Unpaid / Cancel Autopay
                        </button>
                      </div>
                    </div>
                  )}
              </div>

              {/* Payment & Autopay Ledger */}
              {payments.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Subscription & Autopay History
                  </h4>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Date</th>
                          <th className="py-2.5 px-4 font-semibold">Details</th>
                          <th className="py-2.5 px-4 font-semibold">Method</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {payments.slice(0, 6).map((item) => (
                          <tr key={item.paymentId} className="bg-white">
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                              {formatDateLabel(item.createdAtMs)}
                            </td>
                            <td className="py-2.5 px-4 text-slate-800">{item.note}</td>
                            <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                              {item.method}
                            </td>
                            <td className="py-2.5 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                              {item.status === "cancelled" ? (
                                <span className="text-[#DC2626]">Cancelled</span>
                              ) : (
                                <span className="text-slate-950">₹{item.amountInr}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* MODE B: Plan Selection & Checkout */
            <form onSubmit={handleCheckoutSubmit} className="space-y-6">
              {/* 3 Subscription Plan Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const selected = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setLocalError(null);
                      }}
                      className={`pressable text-left p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        selected
                          ? "border-[#1D4ED8] bg-blue-50/50 ring-1 ring-[#1D4ED8] shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-500">{plan.kicker}</span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              selected
                                ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                          </span>
                        </div>

                        <div>
                          <div className="font-display text-lg font-bold text-slate-950">
                            {plan.name}
                          </div>
                          <div className="text-xs text-slate-500">{plan.nameHi}</div>
                        </div>

                        <div className="pt-1">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="font-mono text-3xl font-bold text-slate-950 tabular-nums">
                              ₹{plan.priceInr}
                            </span>
                            <span className="text-xs font-medium text-slate-600">
                              {plan.billingLabel}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#1D4ED8] mt-1">{plan.subLabel}</p>
                        </div>

                        <ul className="space-y-2 pt-2 border-t border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                          {plan.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-2 text-xs font-semibold text-slate-900 flex items-center justify-between">
                        <span>{selected ? "Selected Plan" : "Select Plan"}</span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {plan.isAutopay ? "₹1 → ₹699/yr" : `${plan.durationDays}d`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Inline Checkout Panel */}
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950">
                      {isAutopaySelected
                        ? "UPI Autopay Mandate Setup (₹1 today · ₹699/year within 1 month)"
                        : `Complete Payment for ${selectedPlan.name} (₹${selectedPlan.priceInr})`}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isAutopaySelected
                        ? "If ₹699 payment is not completed within 1 month, Autopay will cancel automatically and tests will lock."
                        : "Instantly unlocks all Mock Tests, Live Tests, Daily Book Schedule, and Paper Scanner tests."}
                    </p>
                  </div>
                  <div className="font-mono text-xl font-bold text-slate-950 tabular-nums shrink-0">
                    Pay ₹{selectedPlan.priceInr}
                  </div>
                </div>

                {isAutopaySelected ? (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="autopay-upi-id"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Enter UPI ID for ₹1 Autopay Mandate (PhonePe / GPay / Paytm / BHIM)
                      </label>
                      <div className="relative">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="autopay-upi-id"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@okaxis or 9876543210@ybl"
                          maxLength={100}
                          required
                          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autopayAccepted}
                        onChange={(e) => setAutopayAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                      />
                      <span>
                        मैं सहमत हूँ कि आज <strong>₹1 UPI Autopay</strong> से टेस्ट शुरू होंगे और{" "}
                        <strong>1 महीने के अंदर ₹699 वार्षिक पेमेंट</strong> अनिवार्य है। 1 महीने में
                        ₹699 पेमेंट न होने पर <strong>Autopay कैंसिल हो जाएगा</strong> और फिर टेस्ट
                        देने के लिए नया प्लान लेना होगा।
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("UPI")}
                        className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          paymentMethod === "UPI"
                            ? "bg-white border-[#1D4ED8] text-[#1D4ED8]"
                            : "bg-transparent border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        UPI (GPay / PhonePe / Paytm)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("Card")}
                        className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          paymentMethod === "Card"
                            ? "bg-white border-[#1D4ED8] text-[#1D4ED8]"
                            : "bg-transparent border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Debit / Credit Card
                      </button>
                    </div>

                    {paymentMethod === "UPI" && (
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="Optional UPI ID (e.g. student@okicici)"
                        maxLength={100}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    )}
                  </div>
                )}

                {(localError || authError) && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626] flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{localError || authError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <RefreshCw className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Secured by Razorpay · Instant unlock synced to your account</span>
                  </div>

                  <button
                    type="submit"
                    disabled={processing}
                    className="pressable inline-flex items-center justify-center gap-2 px-6 min-h-[46px] text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    {selectedPlan.ctaLabel}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
