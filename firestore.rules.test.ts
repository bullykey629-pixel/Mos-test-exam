/**
 * Phase 0 Payload-First Security Spec Test Cases for Test Box Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads against the Eight Pillars.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: "PERMISSION_DENIED";
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 1,
    name: "Unauthenticated subscription read",
    operation: "get",
    path: "/subscriptions/userA",
    auth: null,
    expected: "PERMISSION_DENIED",
  },
  {
    id: 2,
    name: "Cross-user PII subscription read",
    operation: "get",
    path: "/subscriptions/userA",
    auth: { uid: "userB", email: "b@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 3,
    name: "Blanket subscriptions collection list",
    operation: "list",
    path: "/subscriptions",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 4,
    name: "Identity spoofing on create",
    operation: "create",
    path: "/subscriptions/userA",
    auth: { uid: "userB", email: "b@example.com", email_verified: true },
    payload: { userId: "userA", planId: "yearly_599", status: "active" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 5,
    name: "Unverified email write attempt",
    operation: "create",
    path: "/subscriptions/userA",
    auth: { uid: "userA", email: "a@example.com", email_verified: false },
    payload: { userId: "userA", planId: "monthly_51", status: "active" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 6,
    name: "Shadow ghost field injection",
    operation: "create",
    path: "/subscriptions/userA",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { userId: "userA", planId: "yearly_599", isAdmin: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 7,
    name: "Path ID poisoning with invalid characters",
    operation: "create",
    path: "/subscriptions/userA/payments/bad$$id!!",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { paymentId: "bad$$id!!", userId: "userA" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 8,
    name: "Client timestamp forgery on create",
    operation: "create",
    path: "/subscriptions/userA",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { userId: "userA", createdAt: "2020-01-01T00:00:00Z" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 9,
    name: "Immutable createdAt modification on update",
    operation: "update",
    path: "/subscriptions/userA",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { createdAt: "2025-01-01T00:00:00Z" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 10,
    name: "Value poisoning oversized upiId and negative amount",
    operation: "update",
    path: "/subscriptions/userA",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { upiId: "x".repeat(250), amountPaidInr: -99 },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 11,
    name: "Orphaned payment creation without parent subscription",
    operation: "create",
    path: "/subscriptions/userA/payments/pay_orphan_1",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    payload: { paymentId: "pay_orphan_1", userId: "userA", amountInr: 51 },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 12,
    name: "Payment ledger update or deletion attempt",
    operation: "delete",
    path: "/subscriptions/userA/payments/pay_1",
    auth: { uid: "userA", email: "a@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
];
