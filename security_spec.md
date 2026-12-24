# Test Box Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection)**: A subscription document at `/subscriptions/{userId}` contains private billing data (`email`, `upiId`, `mandateRef`). Only the authenticated owner (`request.auth.uid == userId`) can read or write their own document. Blanket `list` on `/subscriptions` is strictly forbidden.
2. **Verified Identity Mandate**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Audit Fields**: `userId` and `createdAt` can never change after document creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Master Gate on Payments Ledger**: Subcollection `/subscriptions/{userId}/payments/{paymentId}` requires the parent `/subscriptions/{userId}` document to exist (using `existsAfter` / `getAfter` to support atomic batch creation with the parent subscription) and belong to `request.auth.uid`.
5. **Append-Only Ledger**: Payment history records cannot be updated or deleted once written (`allow update, delete: if false`).
6. **Plan & Autopay Integrity**: Only valid plan IDs (`monthly_51`, `yearly_599`, `autopay_1_699`), valid statuses (`active`, `autopay_trial`, `autopay_cancelled`, `expired`), valid Autopay states (`none`, `pending_1m`, `paid`, `cancelled`), and bounded numeric/string lengths are accepted.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /subscriptions/userA` with `auth = null`.
2. **Cross-User PII Read**: `GET /subscriptions/userA` authenticated as `userB`.
3. **Blanket Collection Scrape**: `LIST /subscriptions` authenticated as `userA`.
4. **Identity Spoofing on Create**: `CREATE /subscriptions/userA` as `userB` with `userId: "userA"`.
5. **Unverified Email Write**: `CREATE /subscriptions/userA` as `userA` with `email_verified: false`.
6. **Shadow Field Injection**: `CREATE /subscriptions/userA` with extra ghost field `isAdmin: true` or `freeForever: true`.
7. **ID Poisoning**: `CREATE /subscriptions/userA/payments/bad$$id` with invalid characters or >128 chars.
8. **Timestamp Forgery**: `CREATE /subscriptions/userA` with backdated client `createdAt` instead of `request.time`.
9. **Immutable Field Tampering**: `UPDATE /subscriptions/userA` attempting to alter `createdAt` or `userId`.
10. **Value Poisoning**: `UPDATE /subscriptions/userA` setting `upiId` to a 500-character string or `amountPaidInr: -50`.
11. **Orphaned Payment Write**: `CREATE /subscriptions/userA/payments/pay_1` when parent `/subscriptions/userA` does not exist.
12. **Payment Ledger Tampering**: `UPDATE` or `DELETE` on `/subscriptions/userA/payments/pay_1` by the owner.
