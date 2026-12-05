# Recipe Explorer — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict PII Isolation**: `/users/{userId}` stores email, User ID handle, phone, and home delivery address. Only the authenticated owner (`request.auth != null && request.auth.uid == userId`) may read or write their profile. Blanket reads and `list` on `/users` are strictly denied.
2. **Master Gate Relational Integrity**: No `/users/{userId}/kitchen/{docId}` or `/users/{userId}/orders/{orderId}` document can be created or accessed unless the parent `/users/{userId}` document exists and belongs to the authenticated owner.
3. **Identity Integrity & Immutability**: `uid`, `username` (when set), `ownerId`, `orderId`, and `createdAt` must strictly match `request.auth.uid`, path variables, and `request.time` on create, and can never be modified on update.
4. **No Shadow Fields & Strict Sizing**: Every collection enforces `keys().hasAll(...) && keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on action-based updates, `.size()` limits on every string and array, `username` regex `^[a-z0-9._\-]+$` (3–32 chars), and `isValidId()` regex validation (`^[a-zA-Z0-9_\-]+$`) on single-document path IDs.
5. **Order Immutability & Terminal Lock**: Orders in `/users/{userId}/orders/{orderId}` are append-only receipts created with `status == 'Confirmed'` and cannot be deleted or modified by clients after creation.
6. **Secure List Queries**: `allow list` on `/users/{userId}/orders/{orderId}` explicitly verifies `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/userA` with `auth = null`.
2. **Cross-User PII Leak**: `GET /users/userA` signed in as `userB`.
3. **User Enumeration**: `LIST /users` signed in as `userA`.
4. **Shadow Field Injection on Profile**: `CREATE /users/userA` including `{ isAdmin: true, role: "superadmin" }`.
5. **Identity Spoofing on Profile**: `CREATE /users/userA` with `{ uid: "userB" }`.
6. **Fake Client Timestamp**: `CREATE /users/userA` with `createdAt` set to a past date instead of `request.time`.
7. **Immutable Field Tampering**: `UPDATE /users/userA` attempting to change `uid`, `username`, or `createdAt`.
8. **ID & Username Poisoning**: `CREATE /users/userA/orders/../../evil$id` or `username` containing spaces/special chars or > 32 chars.
9. **Orphaned Kitchen State Write**: `CREATE /users/userA/kitchen/state` when parent `/users/userA` does not exist.
10. **Array Exhaustion (Denial of Wallet)**: `CREATE /users/userA/kitchen/state` with 150 `ownedPantryIds` entries (> 100 max).
11. **Value Poisoning on Update**: `UPDATE /users/userA` setting `defaultServings: 999` or `displayName` to a 500-char string.
12. **Order Tampering / Forgery**: `UPDATE /users/userA/orders/ord1` attempting to alter `total: 0` or `DELETE /users/userA/orders/ord1`, or `CREATE` with `status: 'Delivered'`.
