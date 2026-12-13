# GeoShift Security Specification

## 1. Data Invariants
1. **Identity & Workspace Ownership**: Every record in `employees`, `attendanceLogs`, `zones`, and `shifts` carries an immutable `ownerUid` matching `request.auth.uid` on creation.
2. **PII Isolation**: Employee email and phone fields live in `employees` and are strictly readable (`get` and `list`) only by the owning workspace (`resource.data.ownerUid == request.auth.uid`) or verified admin (`isAdmin()`).
3. **Self-Assigned Role Prevention**: Users creating `/users/{userId}` can only assign `role == 'employee'`; admin privileges require either `/admins/{uid}` or verified admin email (`iamdevild192@gmail.com` with `email_verified == true`).
4. **Server Temporal Integrity**: Every `createdAt` and `updatedAt` timestamp must equal `request.time`, and `createdAt` is immutable on update.
5. **Bounded Strings & IDs**: All document IDs match `^[a-zA-Z0-9_-]+$` and `<= 128` chars; all string fields enforce explicit `minLength` and `maxLength` bounds matching `firebase-blueprint.json`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/employees/emp1` -> `PERMISSION_DENIED`.
2. Unverified email write (`email_verified: false`) to `/employees/emp1` -> `PERMISSION_DENIED`.
3. Cross-tenant `get` on `/employees/otherUserDoc` -> `PERMISSION_DENIED`.
4. Cross-tenant `list` without `ownerUid == request.auth.uid` -> `PERMISSION_DENIED`.
5. Shadow field injection (`isAdmin: true`) on `/users/{uid}` create -> `PERMISSION_DENIED`.
6. Self-promotion (`role: 'manager'`) on `/users/{uid}` create by non-admin -> `PERMISSION_DENIED`.
7. Spoofed `ownerUid` (`ownerUid: 'victim'`) on `/employees/emp1` create -> `PERMISSION_DENIED`.
8. Oversized ID string (`1500` chars) on `/employees/{id}` -> `PERMISSION_DENIED`.
9. Client-backdated timestamp (`createdAt: '2020-01-01'`) -> `PERMISSION_DENIED`.
10. Immutable field mutation (`ownerUid` or `createdAt` changed on update) -> `PERMISSION_DENIED`.
11. Type poisoning (`status: 123` or `locked: 'yes'`) on update -> `PERMISSION_DENIED`.
12. Unlisted field mutation (`email` changed in punch update or ghost key added) -> `PERMISSION_DENIED`.
