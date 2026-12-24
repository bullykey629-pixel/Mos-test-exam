import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";

export type RazorpayCheckoutPurpose =
  | "monthly_51"
  | "yearly_599"
  | "autopay_1_699"
  | "autopay_settle_699";

interface PlanOrderSpec {
  purpose: RazorpayCheckoutPurpose;
  planId: "monthly_51" | "yearly_599" | "autopay_1_699";
  amountPaise: number;
  amountInr: number;
  label: string;
  description: string;
}

const PLAN_SPECS: Record<RazorpayCheckoutPurpose, PlanOrderSpec> = {
  monthly_51: {
    purpose: "monthly_51",
    planId: "monthly_51",
    amountPaise: 5100,
    amountInr: 51,
    label: "Most Test Monthly Pass",
    description: "30-day unlimited access to all State & Central Govt exam tests",
  },
  yearly_599: {
    purpose: "yearly_599",
    planId: "yearly_599",
    amountPaise: 59900,
    amountInr: 599,
    label: "Most Test Yearly Pass",
    description: "365-day unlimited access to all State & Central Govt exam tests",
  },
  autopay_1_699: {
    purpose: "autopay_1_699",
    planId: "autopay_1_699",
    amountPaise: 100,
    amountInr: 1,
    label: "Most Test ₹1 Autopay Mandate",
    description: "Start today for ₹1 (₹699/year settlement due within 1 month)",
  },
  autopay_settle_699: {
    purpose: "autopay_settle_699",
    planId: "autopay_1_699",
    amountPaise: 69900,
    amountInr: 699,
    label: "Most Test Yearly Autopay Settlement",
    description: "Complete ₹699 yearly payment for 365-day unlimited test access",
  },
};

interface PendingOrderEntry {
  orderId: string;
  userId: string;
  purpose: RazorpayCheckoutPurpose;
  amountPaise: number;
  createdAt: number;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

const pendingOrders = new Map<string, PendingOrderEntry>();
const verifiedPaymentIds = new Set<string>();

let cachedFirebaseApiKey: string | null = null;

function getFirebaseWebApiKey(): string {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  if (process.env.FIREBASE_WEB_API_KEY?.trim()) {
    cachedFirebaseApiKey = process.env.FIREBASE_WEB_API_KEY.trim();
    return cachedFirebaseApiKey;
  }
  try {
    const configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    const raw = JSON.parse(fs.readFileSync(configPath, "utf8")) as { apiKey?: string };
    if (typeof raw.apiKey === "string" && raw.apiKey.trim()) {
      cachedFirebaseApiKey = raw.apiKey.trim();
      return cachedFirebaseApiKey;
    }
  } catch {
    // Ignore read error
  }
  return "";
}

async function verifyFirebaseBearerToken(req: express.Request): Promise<VerifiedFirebaseUser> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    throw new Error("AUTH_MISSING");
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    throw new Error("AUTH_INVALID");
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    throw new Error("FIREBASE_CONFIG_MISSING");
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!lookupRes.ok) {
    throw new Error("AUTH_INVALID");
  }

  const data = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const user = data.users?.[0];
  if (!user || !user.localId) {
    throw new Error("AUTH_INVALID");
  }

  return {
    uid: user.localId,
    email: typeof user.email === "string" ? user.email : "",
    emailVerified: Boolean(user.emailVerified),
  };
}

function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_KEYS_MISSING");
  }
  return { keyId, keySecret };
}

function razorpayBasicAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`, "utf8").toString("base64")}`;
}

function pruneMaps() {
  const now = Date.now();
  if (pendingOrders.size > 500) {
    for (const [key, entry] of pendingOrders.entries()) {
      if (now - entry.createdAt > 60 * 60_000) {
        pendingOrders.delete(key);
      }
    }
  }
  if (verifiedPaymentIds.size > 2000) {
    const first = verifiedPaymentIds.values().next().value;
    if (first) verifiedPaymentIds.delete(first);
  }
}

function formatMethodLabel(rawMethod: unknown): string {
  const m = typeof rawMethod === "string" ? rawMethod.toLowerCase().trim() : "";
  switch (m) {
    case "upi":
      return "Razorpay UPI";
    case "card":
      return "Razorpay Card";
    case "netbanking":
      return "Razorpay Netbanking";
    case "wallet":
      return "Razorpay Wallet";
    case "emandate":
      return "Razorpay UPI Autopay";
    default:
      return "Razorpay";
  }
}

export function createRazorpayRouter(): express.Router {
  const router = express.Router();

  router.get("/config", (_req, res) => {
    const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const configured = Boolean(keyId && keySecret);
    const mode = !configured
      ? "unconfigured"
      : keyId.startsWith("rzp_live_")
        ? "live"
        : "test";
    res.json({ configured, mode });
  });

  router.post("/create-order", async (req, res) => {
    try {
      const user = await verifyFirebaseBearerToken(req);
      const { keyId, keySecret } = getRazorpayCredentials();

      const rawPurpose = String(req.body?.purpose || "").trim() as RazorpayCheckoutPurpose;
      const spec = PLAN_SPECS[rawPurpose];
      if (!spec) {
        return res.status(400).json({ error: "Invalid subscription plan selected." });
      }

      const rawUpi = typeof req.body?.upiId === "string" ? req.body.upiId.trim().slice(0, 100) : "";
      const receipt = `vt_${spec.purpose.slice(0, 12)}_${Date.now().toString(36)}`.slice(0, 40);

      const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: razorpayBasicAuthHeader(keyId, keySecret),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: spec.amountPaise,
          currency: "INR",
          receipt,
          notes: {
            userId: user.uid,
            email: user.email.slice(0, 160),
            planId: spec.planId,
            purpose: spec.purpose,
            upiId: rawUpi,
          },
        }),
      });

      const orderData = (await orderRes.json().catch(() => null)) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string; reason?: string };
      } | null;

      if (!orderRes.ok || !orderData?.id) {
        const msg =
          orderData?.error?.description ||
          orderData?.error?.reason ||
          "Could not initialize Razorpay order. Please check Razorpay credentials.";
        return res.status(502).json({ error: msg });
      }

      pruneMaps();
      pendingOrders.set(orderData.id, {
        orderId: orderData.id,
        userId: user.uid,
        purpose: spec.purpose,
        amountPaise: spec.amountPaise,
        createdAt: Date.now(),
      });

      return res.json({
        orderId: orderData.id,
        amount: orderData.amount ?? spec.amountPaise,
        currency: orderData.currency ?? "INR",
        keyId,
        planName: spec.label,
        description: spec.description,
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "AUTH_MISSING" || code === "AUTH_INVALID") {
        return res.status(401).json({ error: "Please sign in with Google before paying." });
      }
      if (code === "RAZORPAY_KEYS_MISSING") {
        return res.status(503).json({
          error:
            "Razorpay API keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. Add them in Settings > Secrets.",
        });
      }
      return res.status(500).json({ error: "Failed to create Razorpay order." });
    }
  });

  router.post("/verify", async (req, res) => {
    try {
      const user = await verifyFirebaseBearerToken(req);
      const { keyId, keySecret } = getRazorpayCredentials();

      const orderId = String(req.body?.razorpay_order_id || "").trim();
      const paymentId = String(req.body?.razorpay_payment_id || "").trim();
      const signature = String(req.body?.razorpay_signature || "").trim();
      const rawPurpose = String(req.body?.purpose || "").trim() as RazorpayCheckoutPurpose;
      const spec = PLAN_SPECS[rawPurpose];

      if (!spec) {
        return res.status(400).json({ error: "Invalid subscription plan." });
      }
      if (
        !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
        !/^pay_[a-zA-Z0-9]+$/.test(paymentId) ||
        !/^[a-fA-F0-9]{64}$/.test(signature)
      ) {
        return res.status(400).json({ error: "Invalid Razorpay payment verification payload." });
      }

      if (verifiedPaymentIds.has(paymentId)) {
        return res.status(409).json({ error: "This Razorpay payment has already been applied." });
      }

      const expectedSig = crypto
        .createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const sigBuf = Buffer.from(signature.toLowerCase(), "utf8");
      const expBuf = Buffer.from(expectedSig.toLowerCase(), "utf8");
      const signatureValid =
        sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

      if (!signatureValid) {
        return res.status(400).json({ error: "Razorpay payment signature verification failed." });
      }

      const authHeader = razorpayBasicAuthHeader(keyId, keySecret);

      // Cross-verify both order ownership and payment state directly with Razorpay
      const [orderFetch, paymentFetch] = await Promise.all([
        fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
          headers: { Authorization: authHeader },
        }),
        fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
          headers: { Authorization: authHeader },
        }),
      ]);

      const remoteOrder = (await orderFetch.json().catch(() => null)) as {
        id?: string;
        amount?: number;
        currency?: string;
        notes?: { userId?: string; purpose?: string };
      } | null;

      const remotePayment = (await paymentFetch.json().catch(() => null)) as {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        vpa?: string;
      } | null;

      if (!orderFetch.ok || !remoteOrder?.id || !paymentFetch.ok || !remotePayment?.id) {
        return res.status(502).json({ error: "Could not confirm payment status with Razorpay." });
      }

      const pending = pendingOrders.get(orderId);
      const orderOwnerUid = remoteOrder.notes?.userId || pending?.userId || "";
      if (orderOwnerUid !== user.uid) {
        return res.status(403).json({ error: "Payment order does not belong to the signed-in account." });
      }

      if (
        remoteOrder.amount !== spec.amountPaise ||
        remoteOrder.currency !== "INR" ||
        remotePayment.order_id !== orderId ||
        remotePayment.amount !== spec.amountPaise ||
        remotePayment.currency !== "INR"
      ) {
        return res.status(400).json({ error: "Payment amount or order details did not match selected plan." });
      }

      // If payment is only authorized (manual capture mode), capture it now
      if (remotePayment.status === "authorized") {
        const capRes = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
          {
            method: "POST",
            headers: {
              Authorization: authHeader,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amount: spec.amountPaise,
              currency: "INR",
            }),
          }
        );
        if (!capRes.ok) {
          return res.status(502).json({ error: "Authorized payment could not be captured." });
        }
      } else if (remotePayment.status !== "captured") {
        return res.status(400).json({
          error: `Payment was not completed (status: ${remotePayment.status || "unknown"}).`,
        });
      }

      verifiedPaymentIds.add(paymentId);
      pendingOrders.delete(orderId);

      const safeRef = paymentId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);

      return res.json({
        verified: true,
        paymentId: safeRef,
        orderId,
        planId: spec.planId,
        purpose: spec.purpose,
        amountInr: spec.amountInr,
        methodLabel: formatMethodLabel(remotePayment.method),
        vpa: typeof remotePayment.vpa === "string" ? remotePayment.vpa.slice(0, 100) : "",
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "AUTH_MISSING" || code === "AUTH_INVALID") {
        return res.status(401).json({ error: "Please sign in with Google to verify payment." });
      }
      if (code === "RAZORPAY_KEYS_MISSING") {
        return res.status(503).json({
          error:
            "Razorpay API keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. Add them in Settings > Secrets.",
        });
      }
      return res.status(500).json({ error: "Failed to verify Razorpay payment." });
    }
  });

  return router;
}
