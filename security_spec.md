# Hotel Booking — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified collections/paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Hotel Ownership Integrity**: A `/hotels/{hotelId}` document can only be created by an authenticated, email-verified user setting `ownerId == request.auth.uid`, `slug == hotelId`, and `createdAt == request.time`. `ownerId`, `slug`, and `createdAt` are immortal (immutable on update).
3. **Public vs Draft Hotel Visibility**: Only hotels with `published == true` are publicly readable/listable. Unpublished draft hotels are readable/listable exclusively by their `ownerId` or platform admin.
4. **Master Gate on Bookings**: Every `/hotels/{hotelId}/bookings/{bookingId}` document MUST belong to an existing parent `/hotels/{hotelId}` document (`exists(...)` on create) and store `hotelOwnerId == parentHotel.data.ownerId`.
5. **PII Isolation**: Bookings contain guest PII (`guestName`, `guestEmail`, `guestPhone`). `get` and `list` are strictly restricted to the parent hotel owner (`resource.data.hotelOwnerId == request.auth.uid`), the booking guest (`resource.data.guestUid == request.auth.uid`), or verified platform admin. Never blanket-readable by any signed-in user.
6. **Terminal State Locking**: Once a booking reaches `status == 'completed'` or `status == 'cancelled'`, non-admin users cannot mutate it further.
7. **Volumetric & Array Guarding**: Every string enforces `.size()`, every document ID enforces `isValidId()`, every array enforces `.size() <= MAX` and element checks, and every create/update enforces strict allowlisted keys (`hasOnly`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Hotel Create**: `POST /hotels/rogue` with `auth = null`.
2. **Owner Spoofing on Create**: User A creates `/hotels/spoof` with `ownerId: "user-b"`.
3. **Shadow Ghost Field on Hotel Create**: User A creates `/hotels/ghost` adding `isVerified: true`.
4. **Immutable Field Tamper on Hotel Update**: Owner attempts to change `ownerId` or `createdAt` on `/hotels/kaldra-custom`.
5. **Unverified Email Write**: User with `email_verified: false` attempts to create or update a hotel.
6. **ID Poisoning Attack**: Create hotel with 200-char ID or invalid characters (`../admin`).
7. **Array Exhaustion Attack**: Hotel create with `rooms` array containing 50 entries (`> 24`).
8. **Orphaned Booking Create**: Guest creates `/hotels/nonexistent-hotel/bookings/bk1` where parent hotel does not exist.
9. **Hotel Owner Spoofing in Booking**: Guest creates booking under `/hotels/h1/bookings/bk2` with `hotelOwnerId` not matching `/hotels/h1`'s actual `ownerId`.
10. **Cross-Guest PII Read**: Signed-in User C attempts `get` or `list` on User B's booking at `/hotels/h1/bookings/bk3`.
11. **Terminal State Resurrection**: Guest or owner attempts to change a `cancelled` booking back to `confirmed`.
12. **Client Timestamp Forgery**: Create or update sending a backdated `createdAt` or `updatedAt != request.time`.
