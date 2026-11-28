# Security Specification — CashInvite Kinshasa Admin

## 1. Data Invariants
1. **Admin-Only Access**: All operational collections (`app_users`, `referrals`, `withdrawals`, `tasks`, `notifications`, `settings`) contain sensitive financial balances, phone numbers (PII), and payout controls. Only verified administrators (`email_verified == true` and bootstrapped owner email or `/admins/{uid}` document) can read or write.
2. **PII Isolation**: Phone numbers (`phone`, `referredPhone`) are strictly protected inside `isAdmin()` boundaries; blanket `isSignedIn()` reads are forbidden.
3. **Immutable Audit Trail**: Once a withdrawal reaches a terminal state (`approved` or `rejected`), its `amountUsd`, `userId`, and `createdAt` cannot be modified except by an explicit `isAdmin()` correction, and status transitions must validate enum values.
4. **Input Boundaries**: All IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), strings enforce strict `.size()` limits, numeric amounts are bounded (`>= 0` and `<= 100000`), and timestamps use `request.time`.
5. **Anti-Shadow-Field**: Every `create` and `update` enforces `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)` via standalone `isValid*()` helpers.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/app_users` -> `PERMISSION_DENIED`
2. Non-admin signed-in user reading `/app_users/{id}` (PII phone leak) -> `PERMISSION_DENIED`
3. Unverified email admin (`email_verified: false`) attempting `/withdrawals` update -> `PERMISSION_DENIED`
4. Self-escalation: user creating `/admins/{uid}` with `role: "owner"` -> `PERMISSION_DENIED`
5. Shadow field injection on `/tasks/{id}` (`isVerified: true` extra key) -> `PERMISSION_DENIED`
6. Path ID poisoning (`../bad_id` or >128 char ID) on `/app_users/{id}` -> `PERMISSION_DENIED`
7. Negative withdrawal amount (`amountUsd: -50`) on `/withdrawals/{id}` -> `PERMISSION_DENIED`
8. Invalid Mobile Money provider (`provider: "WesternUnion"`) -> `PERMISSION_DENIED`
9. Client-spoofed `createdAt` timestamp on `/notifications/{id}` -> `PERMISSION_DENIED`
10. Over-sized string (`fullName` > 100 chars) on `/app_users/{id}` -> `PERMISSION_DENIED`
11. Modifying immutable `userId` or `createdAt` during `/withdrawals/{id}` update -> `PERMISSION_DENIED`
12. Negative `minWithdrawalUsd` or `signupBonusUsd` on `/settings/global` -> `PERMISSION_DENIED`
