# Security Specification — Marina Winter STEM Challenge 2027 (Firestore)

## 1. Data Invariants
1. **PII Isolation**: Recipient emails (`email`, `emailHash`) live ONLY in `/adminCertificates/{certId}`, readable and writable exclusively by verified admins (`isAdmin()`). Public `/certificates/{certId}` and `/certificateClaims/{emailHash}` never contain plaintext email addresses.
2. **No Enumeration / Scraping**: `allow list` is disabled (`false`) on `/certificates` (for non-admins), `/certificateClaims`, and `/admins`. Anyone verifying a certificate must know its exact ID; anyone claiming must know the exact email (hashed client-side via SHA-256).
3. **Atomic Claim Sync**: Claiming a certificate MUST atomically update both `/certificates/{certId}` and `/certificateClaims/{emailHash}` in a single `writeBatch` setting `claimedAt = request.time` and `updatedAt = request.time`.
4. **Terminal Claim Lock**: Once `claimedAt != null`, non-admins can NEVER alter `claimedAt` or any other field on `/certificates/{certId}` or `/certificateClaims/{emailHash}`.
5. **Admin Identity Verification**: Admin privileges require Google Sign-In (`request.auth.token.firebase.sign_in_provider == 'google.com'`), `request.auth.token.email_verified == true`, and a lowercase email strictly in `['yohanyinyuchang@gmail.com', 'yohanychang@gmail.com', 'waynechangfamily@gmail.com']`.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated read of PII**: Unauthenticated `get`/`list` on `/adminCertificates`.
2. **Spoofed admin email (unverified)**: Auth token `{ email: 'waynechangfamily@gmail.com', email_verified: false }` writing `/adminCertificates/{id}`.
3. **Non-admin scraping certificates**: Authenticated regular user `list` on `/certificates`.
4. **Enumeration of claim hashes**: Unauthenticated `list` on `/certificateClaims`.
5. **Direct create by participant**: Non-admin `create` on `/certificates/MWSC-2027-FAKE-0001`.
6. **Shadow field injection**: Admin/user `create` or `update` adding `{ isWinnerOverride: true }`.
7. **Invalid ID poisoning**: Creating `/certificates/../../hacked` or a 1,500-char ID.
8. **Value poisoning on claim**: Public `update` on `/certificateClaims/{hash}` setting `{ tier: 'first_place', claimedAt: request.time }`.
9. **Fake timestamp on claim**: Public `update` setting `{ claimedAt: new Date('2020-01-01') }` instead of `request.time`.
10. **Non-atomic claim bypass**: Updating `/certificates/{certId}` `claimedAt` without atomically updating `/certificateClaims/{emailHash}` in the same batch.
11. **Re-claiming / resetting terminal state**: Public `update` resetting `claimedAt` from a timestamp back to `null`.
12. **Self-assigning admin role**: Authenticated user `create` on `/admins/{theirUid}`.
