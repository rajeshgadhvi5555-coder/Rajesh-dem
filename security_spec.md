# Security Specification & Threat Model — Digital Manager Pro

## 1. Data Invariants
1. **Strict Workspace Ownership**: Every document in `users/{userId}` and all subcollections (`settings`, `activities`, `socialPosts`, `adCampaigns`, `contentCalendar`, `leads`, `eodReports`, `customRecords`) MUST carry `ownerId == userId` and is readable/writable exclusively by the verified authenticated user (`request.auth.uid == userId && request.auth.token.email_verified == true`) or a verified admin.
2. **Master Gate Integrity**: Subcollection documents can only be created when the parent `users/{userId}` document already exists (`exists(/databases/$(database)/documents/users/$(userId))`).
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be modified after creation.
4. **Server-Enforced Temporal Integrity**: `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both creation and update.
5. **Archived Terminal State Lock**: Records transitioned to `status == 'Archived'` cannot be modified by non-admin users.
6. **Zero-Shadow-Field Strictness**: Every `create` validates exact allowed keys (`hasAll` + `hasOnly`), and every `update` validates `affectedKeys().hasOnly(...)` along with full entity schema validation.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read or write `/users/u1/activities/a1` with `auth = null`.
2. **Unverified Email Spoof**: Write `/users/u1/leads/l1` with `auth = { uid: 'u1', token: { email: 'rajeshgadhvi5555@gmail.com', email_verified: false } }`.
3. **Cross-Tenant PII Leak**: Read `/users/u1/leads/l1` (contains customer contactNumber) as `auth = { uid: 'u2', token: { email_verified: true } }`.
4. **Blanket List Scraping**: List `/users/u1/activities` as `u2` without matching `resource.data.ownerId == request.auth.uid`.
5. **Identity Spoofing on Create**: Create `/users/u1/activities/a1` as `u1` with `ownerId: 'u2'`.
6. **Shadow Field Injection**: Create `/users/u1/activities/a1` with an extra undeclared field `isVerified: true` or `adminOverride: true`.
7. **ID Poisoning**: Create `/users/u1/activities/..%2Fadmin` or a 300-character invalid document ID.
8. **Timestamp Forgery**: Create `/users/u1/leads/l1` with a client-supplied past `createdAt` instead of `request.time`.
9. **Immutable Field Tampering**: Update `/users/u1/adCampaigns/c1` changing `ownerId` or `createdAt`.
10. **Negative Financial / Metric Injection**: Create `/users/u1/adCampaigns/c1` with `amountSpent: -500` or `leads: -10`.
11. **Resource Exhaustion (1MB String Bomb)**: Create `/users/u1/activities/a1` with `activityName` of length 5000 characters.
12. **Terminal Archive Mutation**: Non-admin user updating an activity whose existing `status` is `'Archived'`.
