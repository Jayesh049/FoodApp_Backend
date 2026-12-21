# FoodApp meal plan API

The checkout service loads each plan from MongoDB and calculates the charge from the stored price, discount and requested quantity. The browser can close before payment confirmation arrives. A Razorpay webhook and an admin reconciliation path let the API finish the booking later.

[React client](https://github.com/Jayesh049/FoodApp_Frontend) · [Demo](https://foodapp-frontend-z1zg.onrender.com/) · [API health](https://foodapp-backend-joksepha.onrender.com/health) · [Project origins](docs/BUILT_VS_TEMPLATE.md) · [CI workflow](.github/workflows/ci.yml)

![Vegetarian meal plans on the FoodApp home page](screenshots/live-home.png)

## Trace an order

```mermaid
flowchart TD
    UI["React cart"] --> API["Express checkout"]
    API --> DB[("MongoDB plans and bookings")]
    API --> RP["Razorpay order"]
    RP --> CB["Browser callback or webhook"]
    CB --> CF["Confirm payment"]
    Sync["Admin reconciliation"] --> CF
    CF --> DB
```

| Question | Code to read |
| --- | --- |
| What amount is charged? | [Pricing](utilities/checkoutPricing.js) rounds each discounted line to two decimal places, adds the lines and converts rupees to paise. |
| What ties the payment to a booking? | The [booking controller](controller/bookingController.js) saves pending bookings, creates a provider order, then links the order ID to the user and booking IDs. A repeated creation request can reuse an existing order for that user and idempotency key. |
| What happens if confirmation arrives twice? | [Confirmation](utilities/confirmCheckout.js) checks for a recorded payment or paid checkout. It records a duplicate event instead of confirming pending bookings again. |
| What if a write fails? | The [transaction wrapper](utilities/moneyTransaction.js) uses a MongoDB session where supported. Its standalone fallback cannot make multiple writes atomic. Test interruption and recovery on a replica set before relying on this behavior. |

Read the [payment flow](docs/PAYMENTS.md) and the [in-memory tests](tests/interviewProof.test.js) together. The tests cover pricing, ownership and repeat confirmation. They do not simulate a production payment gateway or prove recovery under every race.

## Run locally

Use Node.js with npm and a disposable MongoDB database. The [CI workflow](.github/workflows/ci.yml) specifies the Node version it runs. Start from this repository's root.

```sh
npm ci
cp .env.example .env
```

Set `DB_LINK` to the test database and choose a new local `JWTSECRET`. Both are required by [startup validation](utilities/config.js). Keep the file private. Set `FRONTEND_URL` to the exact browser origin, which defaults to `http://localhost:3001`.

```sh
npm start
```

Open [liveness](http://localhost:3000/health) and [database readiness](http://localhost:3000/health/ready) separately. The first checks the process. The second can report a database outage while the process still responds. Browse [OpenAPI](http://localhost:3000/api/docs) or [the JSON specification](http://localhost:3000/api/docs.json). The API defaults to port 3000.

Run `npm test` from the root. Tests use the Node test runner. Integration tests may download a MongoDB binary on the first run. Use only synthetic data, and keep live payment credentials out of local tests.

## Other features

- Sessions use an HTTP-only JWT cookie. [Session handling](utilities/sessionCookies.js) checks CSRF tokens on protected writes. The API checks ownership and administrator roles separately.
- [Routes](routes) include plans, profile, reviews, delivery, media, sections and contact. The [error handler](middleware/errorHandler.js) attaches request IDs to error responses.
- Razorpay checkout uses `KEY_ID`, `KEY_SECRET` and `WEBHOOK_SECRET`. Optional Stripe support uses separate credentials. Use provider test mode only for demonstrations.
- Nodemailer uses `APP_EMAIL` and `APP_PASSWORD` for account emails. User and admin seeding, monitoring and other service settings are covered in the [deployment notes](docs/DEPLOY.md).
- Optional suggestions use Ollama and an Atlas vector index with a plan-name fallback. See [setup](docs/RAG_SETUP.md). Core plan browsing works independently of semantic search.

![A plan with its image and displayed price](screenshots/live-plan.png)

## Contributing

Use a focused pull request with a reproduction, expected behavior and a regression test. For checkout changes, include a repeat notification and an interrupted write in your test plan. Remove secrets and customer data from screenshots and logs.

[Architecture](docs/ARCHITECTURE.md) · [Threat model](docs/THREAT_MODEL.md) · [MIT license](LICENSE)
