# NEXO ONE Firestore Security Specification

## Phase 0: Data Invariants & Access Control Matrix
1. **Default-Deny Baseline**: Any collection/path not explicitly matched is denied for both reads and writes.
2. **Private PII Isolation (`users/{userId}`)**:
   - `get`: Allowed only when `request.auth != null && (request.auth.uid == userId || isAdmin())`.
   - `list`: Allowed only when `isAdmin()` (prevents enumeration of member emails/phones).
   - `create`: Allowed only when `request.auth != null && request.auth.uid == userId`, `isValidId(userId)`, `role == 'member'`, `email == request.auth.token.email`, `provider in ['google', 'facebook']`, `createdAt == request.time`, `updatedAt == request.time`, and exact key allowlist matches.
   - `update`:
     - Owner path: only mutable fields `displayName`, `photoURL`, `phone`, `companyName`, `updatedAt` may change (`affectedKeys().hasOnly(...)`). `uid`, `email`, `provider`, `role`, and `createdAt` are immutable.
     - Admin path: verified admin may update `role` within `['member', 'admin']` and profile fields while keeping `uid`, `email`, `provider`, `createdAt` immutable.
   - `delete`: Owner or verified admin.
3. **Admin Marker Registry (`admins/{userId}`)**:
   - `get`: Owner or verified admin.
   - `list`: Verified admin only.
   - `create/update/delete`: Allowed only for verified `isSuperAdmin()` (`request.resource.data` strictly locked to `role: 'admin'` and `grantedAt: request.time`). Regular users cannot modify.
4. **Bootstrapped Super Admin Check**:
   - Verified email check requires `request.auth.token.email_verified == true && request.auth.token.email in ['taminhnghia.com@gmail.com', 'unicoffee.vn@gmail.com']`.
   - `isAdmin()` includes `isSuperAdmin()` or an existing `admins/{request.auth.uid}` document.
5. **Facebook OAuth Session Isolation**:
   - Facebook OAuth runs strictly through the Express backend (`server.ts`) using HttpOnly/Secure/SameSite=None cookies. Access tokens never enter Firestore or browser JS.

## Dirty Dozen Verification Cases (Expected Outcomes)
1. Unauthenticated `get /users/u1` -> DENY
2. Unauthenticated `create /users/u1` -> DENY
3. User `u1` `get /users/u2` (cross-user PII read) -> DENY
4. User `u1` `list /users` (collection enumeration) -> DENY
5. User `u1` `create /users/u1` with `role: 'admin'` (privilege escalation) -> DENY
6. User `u1` `create /users/u1` with `email: 'spoof@evil.com'` -> DENY
7. User `u1` `create /users/u1` with unexpected field `isVerified: true` -> DENY
8. User `u1` `create /users/u1` with client-forged `createdAt` -> DENY
9. User `u1` `update /users/u1` mutating `role` -> DENY
10. User `u1` `update /users/u1` with `displayName` exceeding 120 chars or `photoURL: 'javascript:alert(1)'` -> DENY
11. User `u1` `write /admins/u1` -> DENY
12. Verified owner `u1` `create /users/u1` with valid `role: 'member'`, then `update /users/u1` changing `phone` and `companyName` with `updatedAt == request.time` -> ALLOW
