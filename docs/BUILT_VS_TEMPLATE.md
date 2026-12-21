# Project origins and scope

This project began with a Create React App shell, a learning API built in Express and MongoDB, and visual assets from the Genrich restaurant design. The current client uses Vite and TypeScript.

## What changed

| Area | Work in the two repositories |
| --- | --- |
| Storefront | Vegetarian plan catalog, photo-led home sections, dish stories, suggestions, cart and lazy routes. |
| Access | Cookie sessions, CSRF handling, restricted admin screens, ownership checks and API roles. |
| Payments | Stored-plan pricing, Razorpay order creation, callbacks, webhooks and reconciliation. The API also has optional Stripe support. |
| Suggestions | Optional Ollama and Atlas vector search with a plan-name fallback. |
| Delivery | HTTP tests, Playwright specifications, API documentation, an API Dockerfile, CI workflows and screenshots. |

## Limits

The project demonstrates a booking flow. The repository documents no independently audited payment guarantee, production traffic figures or external security assessment. The [deployment guide](DEPLOY.md) covers the two separate repositories. See the [architecture](ARCHITECTURE.md) and [payment notes](PAYMENTS.md) for implementation details.
