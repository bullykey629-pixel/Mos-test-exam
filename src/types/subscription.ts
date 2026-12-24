export type SubscriptionPlanId = "monthly_51" | "yearly_599" | "autopay_1_699";

export type SubscriptionStatus =
  | "active"
  | "autopay_trial"
  | "autopay_cancelled"
  | "expired";

export type AutopayStatus = "none" | "pending_1m" | "paid" | "cancelled";

export type PaymentEventKind =
  | "monthly_payment"
  | "yearly_payment"
  | "autopay_setup_1"
  | "autopay_yearly_699"
  | "autopay_cancelled";

export interface SubscriptionRecord {
  userId: string;
  email: string;
  planId: SubscriptionPlanId;
  status: SubscriptionStatus;
  amountPaidInr: number;
  renewalAmountInr: number;
  autopayEnabled: boolean;
  autopayStatus: AutopayStatus;
  upiId: string;
  mandateRef: string;
  startedAtMs: number;
  autopayDueAtMs: number;
  expiresAtMs: number;
  cancelledReason: string;
}

export interface SubscriptionPaymentRecord {
  paymentId: string;
  userId: string;
  planId: SubscriptionPlanId;
  kind: PaymentEventKind;
  amountInr: number;
  status: "success" | "failed" | "cancelled";
  method: string;
  reference: string;
  note: string;
  createdAtMs: number;
}

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  nameHi: string;
  priceInr: number;
  billingLabel: string;
  subLabel: string;
  kicker: string;
  durationDays: number;
  isAutopay: boolean;
  autopayRenewalInr?: number;
  features: string[];
  ctaLabel: string;
}

export const DAY_MS = 24 * 60 * 60 * 1000;
export const ONE_MONTH_MS = 30 * DAY_MS;
export const ONE_YEAR_MS = 365 * DAY_MS;

export const SUBSCRIPTION_PLANS: PlanDefinition[] = [
  {
    id: "monthly_51",
    name: "Monthly Pass",
    nameHi: "मासिक पास",
    priceInr: 51,
    billingLabel: "/ month",
    subLabel: "Unlock all State & Central exam tests for 30 days",
    kicker: "Flexible Monthly · 30 Days",
    durationDays: 30,
    isAutopay: false,
    features: [
      "All 28 States + UT Govt Job Exams (State PSC, Police, Patwari, TET, Clerk)",
      "All Central Exams (SSC, UPSC, NEET, JEE, Railway, Banking)",
      "All-India Live Tests, Daily Book Schedule & Scanned Paper CBT",
      "Full Answer Key & Step-by-Step Solutions",
    ],
    ctaLabel: "Pay ₹51 & Start Tests",
  },
  {
    id: "yearly_599",
    name: "Yearly Pass",
    nameHi: "वार्षिक पास",
    priceInr: 599,
    billingLabel: "/ year",
    subLabel: "Full 1 year (365 days) — all State & Central Job Exams",
    kicker: "Best Value · 365 Days One-Time",
    durationDays: 365,
    isAutopay: false,
    features: [
      "365 Days Unlimited Access to All 28 States + Central Govt Job Tests",
      "Save ₹100 compared to ₹699 Autopay Yearly Plan",
      "UPPSC, BPSC, RPSC, MPPSC, MPSC, TNPSC, Police, Patwari & Live Tests",
      "One-time payment — zero Autopay cancellation risk",
    ],
    ctaLabel: "Pay ₹599 & Unlock 1 Year",
  },
  {
    id: "autopay_1_699",
    name: "₹1 Autopay Yearly",
    nameHi: "₹1 ऑटोपे वार्षिक प्लान",
    priceInr: 1,
    billingLabel: "today · then ₹699/year",
    subLabel: "₹699 Autopay settlement is mandatory within 1 month",
    kicker: "UPI Autopay Mandate · 1-Month Pay Window",
    durationDays: 30,
    isAutopay: true,
    autopayRenewalInr: 699,
    features: [
      "Unlock all 28 States Govt Job & Central Tests today for just ₹1",
      "Get 1 year of access upon completing the ₹699 yearly Autopay within 1 month",
      "Autopay will automatically cancel if payment is not completed within 1 month",
      "Tests will lock as soon as Autopay cancels — a new plan will be required",
    ],
    ctaLabel: "Pay ₹1 & Activate Autopay",
  },
];

export interface SubscriptionAccessEvaluation {
  hasAccess: boolean;
  effectiveStatus: SubscriptionStatus | "none";
  needsAutoCancelPersist: boolean;
  daysLeft: number;
  reason: string;
}

export function evaluateSubscriptionAccess(
  sub: SubscriptionRecord | null,
  nowMs: number = Date.now()
): SubscriptionAccessEvaluation {
  if (!sub) {
    return {
      hasAccess: false,
      effectiveStatus: "none",
      needsAutoCancelPersist: false,
      daysLeft: 0,
      reason: "Active subscription required to start tests.",
    };
  }

  // Rule 1: Autopay ₹1 trial MUST settle ₹699 within 1 month, otherwise Autopay auto-cancels & locks tests
  if (sub.planId === "autopay_1_699" && sub.status === "autopay_trial") {
    const dueMs = sub.autopayDueAtMs > 0 ? sub.autopayDueAtMs : sub.startedAtMs + ONE_MONTH_MS;
    if (nowMs >= dueMs) {
      return {
        hasAccess: false,
        effectiveStatus: "autopay_cancelled",
        needsAutoCancelPersist: true,
        daysLeft: 0,
        reason:
          "1-month Autopay ₹699 payment was not completed. Autopay has been cancelled and tests are locked.",
      };
    }
    const daysLeft = Math.max(1, Math.ceil((dueMs - nowMs) / DAY_MS));
    return {
      hasAccess: true,
      effectiveStatus: "autopay_trial",
      needsAutoCancelPersist: false,
      daysLeft,
      reason: "",
    };
  }

  // Rule 2: Active paid subscription (Monthly ₹51, Yearly ₹599, or Paid Autopay ₹699)
  if (sub.status === "active") {
    if (nowMs >= sub.expiresAtMs) {
      return {
        hasAccess: false,
        effectiveStatus: "expired",
        needsAutoCancelPersist: true,
        daysLeft: 0,
        reason: "Your subscription validity has expired. Please choose a plan to continue tests.",
      };
    }
    const daysLeft = Math.max(1, Math.ceil((sub.expiresAtMs - nowMs) / DAY_MS));
    return {
      hasAccess: true,
      effectiveStatus: "active",
      needsAutoCancelPersist: false,
      daysLeft,
      reason: "",
    };
  }

  // Rule 3: Cancelled Autopay or Expired plan — tests strictly locked
  if (sub.status === "autopay_cancelled") {
    return {
      hasAccess: false,
      effectiveStatus: "autopay_cancelled",
      needsAutoCancelPersist: false,
      daysLeft: 0,
      reason:
        sub.cancelledReason ||
        "1-month Autopay ₹699 payment was not completed. Autopay has been cancelled.",
    };
  }

  return {
    hasAccess: false,
    effectiveStatus: "expired",
    needsAutoCancelPersist: false,
    daysLeft: 0,
    reason:
      sub.cancelledReason ||
      "Your subscription has expired. Please select a subscription plan to start tests.",
  };
}

export function getPlanById(planId: SubscriptionPlanId): PlanDefinition {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
}
