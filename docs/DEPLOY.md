# Running FoodApp from its two repositories

Use the root of each checkout. The API and web client are separate projects. Each has its own lockfile and environment. Use local test data, keep provider credentials on the API host and keep all secret values out of Git.

| Setting | [API](https://github.com/Jayesh049/FoodApp_Backend) | [Client](https://github.com/Jayesh049/FoodApp_Frontend) |
| --- | --- | --- |
| Local commands | `npm ci`, then `npm start` | `npm ci`, then `npm start` |
| Default origin | `http://localhost:3000` | `http://localhost:3001` |
| Peer origin | `FRONTEND_URL` must match the browser origin exactly | `VITE_API_ORIGIN` points at the API origin, without `/api/v1` |
| Hosted build | `npm ci` in a Node web service | `npm ci && npm run build` in a static site |
| Host settings | Start with `npm start`. Use the host's `PORT`. | Publish `build/`. Configure SPA routes to fall back to `index.html`. |

## API environment

Start with the local `.env.example`. The startup check requires `DB_LINK` and `JWTSECRET`. Use separate values per environment. Treat the database as disposable for local work.

- For admin or demo account seeding, use private host settings for the corresponding `ADMIN_EMAIL` / `ADMIN_PASSWORD` or `DEMO_EMAIL` / `DEMO_PASSWORD` pair. Never use a privileged account as the shared demo.
- For email, configure `APP_EMAIL` and `APP_PASSWORD` in the API environment only.
- For Razorpay use test credentials in demonstrations, including a separate `WEBHOOK_SECRET`. Checkout requires `KEY_ID` and `KEY_SECRET`. See [payment handling](PAYMENTS.md).
- Use HTTPS in production. Review `COOKIE_SAME_SITE` for the deployment topology. Cross-site cookies require `none` and Secure. Browser privacy settings can still prevent them.
- Optional Sentry settings are `SENTRY_DSN` for the API and `VITE_SENTRY_DSN` for the client. Rebuild the client when public settings change. All `VITE_` configuration is browser-visible.

An earlier deployment note records a previously committed database URI. Confirm revocation with the database owner before reusing that environment. Update the private host configuration after rotation.

## Verify a release

1. Check the API process at `/health` and database readiness at `/health/ready`. Open `/api/docs` and verify the API JSON at `/api/docs.json`.
2. Test the home page and a direct visit to `/allPlans`. Check that navigation, plans and uploaded images work from the chosen browser origin.
3. In a test environment, verify sign-in and sign-out with a synthetic account. Confirm the admin UI stays out of the ordinary user flow.
4. Run the [API tests](https://github.com/Jayesh049/FoodApp_Backend/tree/main/tests) and [client smoke checks](https://github.com/Jayesh049/FoodApp_Frontend/tree/main/e2e). Use test credentials only.
5. Keep the previous build and settings available for rollback. A successful build alone does not confirm that a hosted deployment completed.

The [API Dockerfile](https://github.com/Jayesh049/FoodApp_Backend/blob/main/Dockerfile) builds the service. It requires a separate MongoDB instance. Neither repository supplies the former combined Compose setup.
