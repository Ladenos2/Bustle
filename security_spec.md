# Flint Transit Security Specification

## 1. Data Invariants
- A `Booking` must be linked to a valid `User` (the requester) and a valid `Vehicle` of type `premium`.
- `walletBalance` in `User` profile can only be decreased by a transaction or increased by a verified MoMo top-up (backend/admin only).
- `LiveLocation` can only be updated by a "Driver" or "System" role (though for this demo, we might allow the vehicle document to dictate who can write to it).
- `Report` must have a `userId` matching the sender.

## 2. The Dirty Dozen (Attack Payloads)
1. **Identity Spoofing**: User A tries to update User B's `walletBalance`.
2. **Resource Poisoning**: User tries to create a `Vehicle` with a 1MB string as ID.
3. **Price Manipulation**: User tries to create a `Booking` with `amountPaid: 0.01`.
4. **State Shortcutting**: User tries to set a `Booking` status to 'verified' without payment.
5. **PII Leak**: User A tries to read User B's private `email`.
6. **Orphaned Write**: User tries to book a seat on a non-existent vehicle.
7. **Timestamp Fraud**: User sends a `Report` with a `timestamp` set 1 hour in the past.
8. **Shadow Field Injection**: User adds `isAdmin: true` to their profile.
9. **Mass Scraping**: Anonymous user attempts to list all `User` profiles.
10. **Seat Stealing**: User tries to overwrite another user's `Booking` for the same seat.
11. **Balance Reset**: User tries to reset their own `walletBalance` to a higher value.
12. **Zombie Update**: User tries to update a `Booking` after the trip has completed.

## 3. Test Runner Concept
The tests will verify that:
- `auth.uid` must match `resource.id` for `/users/{userId}`.
- `write` to `/vehicles` is blocked for non-admins.
- `bookings` creation requires checking `exists()` on vehicle and `get()` for price validation.
