import { fetchApiJson } from "./api";

export type RazorpayCheckoutPurpose =
  | "monthly_51"
  | "yearly_599"
  | "autopay_1_699"
  | "autopay_settle_699";

export interface RazorpayVerifiedResult {
  verified: boolean;
  paymentId: string;
  orderId: string;
  planId: "monthly_51" | "yearly_599" | "autopay_1_699";
  purpose: RazorpayCheckoutPurpose;
  amountInr: number;
  methodLabel: string;
  vpa: string;
}

interface RazorpayCreateOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  planName: string;
  description: string;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedEvent {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (response: RazorpayFailedEvent) => void) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let scriptLoadPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout is only supported in the browser."));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          scriptLoadPromise = null;
          reject(new Error("Could not load Razorpay Checkout. Check your internet connection."));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error("Could not load Razorpay Checkout. Check your internet connection."));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function runRazorpayCheckout(params: {
  idToken: string;
  purpose: RazorpayCheckoutPurpose;
  customerName: string;
  customerEmail: string;
  upiId?: string;
}): Promise<RazorpayVerifiedResult> {
  await loadRazorpayCheckoutScript();

  const RazorpayCtor = window.Razorpay;
  if (!RazorpayCtor) {
    throw new Error("Razorpay Checkout SDK is unavailable.");
  }

  const order = await fetchApiJson<RazorpayCreateOrderResponse>(
    "/api/payments/razorpay/create-order",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        purpose: params.purpose,
        upiId: params.upiId || "",
      }),
    },
    30_000
  );

  return new Promise<RazorpayVerifiedResult>((resolve, reject) => {
    let settled = false;

    const rzp = new RazorpayCtor({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "Mock Test",
      description: order.description,
      order_id: order.orderId,
      prefill: {
        name: params.customerName || "Student",
        email: params.customerEmail || "",
        ...(params.upiId ? { vpa: params.upiId } : {}),
      },
      notes: {
        purpose: params.purpose,
      },
      theme: {
        color: "#1D4ED8",
      },
      modal: {
        ondismiss: () => {
          if (!settled) {
            settled = true;
            reject(new Error("Razorpay payment was cancelled before completion."));
          }
        },
      },
      handler: (response: RazorpayHandlerResponse) => {
        void (async () => {
          try {
            const verified = await fetchApiJson<RazorpayVerifiedResult>(
              "/api/payments/razorpay/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${params.idToken}`,
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  purpose: params.purpose,
                }),
              },
              30_000
            );
            if (!settled) {
              settled = true;
              resolve(verified);
            }
          } catch (err) {
            if (!settled) {
              settled = true;
              reject(
                err instanceof Error
                  ? err
                  : new Error("Razorpay payment signature verification failed.")
              );
            }
          }
        })();
      },
    });

    rzp.on("payment.failed", (failedEvent: RazorpayFailedEvent) => {
      if (!settled) {
        settled = true;
        reject(
          new Error(
            failedEvent?.error?.description ||
              failedEvent?.error?.reason ||
              "Razorpay payment failed. Please try again."
          )
        );
      }
    });

    rzp.open();
  });
}
