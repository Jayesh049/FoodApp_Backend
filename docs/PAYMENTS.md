# Meal plan payment flow

The [booking controller](https://github.com/Jayesh049/FoodApp_Backend/blob/main/controller/bookingController.js) orchestrates checkout. Use provider test mode and synthetic data for demonstrations.

1. The authenticated user submits plan IDs and quantities to `POST /api/v1/booking/`. The API looks up stored prices and discounts. It can reuse an existing order when given the same user and idempotency key.
2. The API creates pending bookings, requests an INR order from Razorpay and then stores that order ID with the user and booking IDs. An interruption between those writes needs separate recovery testing.
3. The client loads the public key from `GET /api/getkey`. The API checks the callback signature at `POST /api/v1/booking/verification` before attempting confirmation. The webhook at `POST /api/v1/booking/webhook` checks the raw body with its own secret.
4. [Shared confirmation](https://github.com/Jayesh049/FoodApp_Backend/blob/main/utilities/confirmCheckout.js) validates the requesting user when present and checks requested booking IDs against the stored order. It updates linked pending bookings, records payment and updates checkout status. It records a duplicate event if it has already seen the payment or the checkout is paid.

## Failure handling

The [transaction wrapper](https://github.com/Jayesh049/FoodApp_Backend/blob/main/utilities/moneyTransaction.js) prefers a MongoDB transaction. A standalone database may fall back to independent writes. Duplicate detection and atomic updates are separate properties.

When the browser closes early, an administrator can reconcile pending checkouts older than the default 15 minutes via `POST /api/v1/booking/reconcile` or the API's reconciliation script. The current code checks the provider's order status. It tries to confirm a paid order when payment details are available, skips a paid order with no payment ID, and marks an unpaid order failed. Reconciliation changes state. Use isolated fixtures when testing it.

Administrators can inspect recent events at `GET /api/v1/booking/events`. Compare this behavior with the [tests](https://github.com/Jayesh049/FoodApp_Backend/blob/main/tests/interviewProof.test.js). Test mode needs `KEY_ID`, `KEY_SECRET` and `WEBHOOK_SECRET` on the API. Never add these private settings to the browser bundle.
