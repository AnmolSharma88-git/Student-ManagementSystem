# StudentSystem backend

Express API for the Campusly React frontend. The backend remains the source of truth for API data, validation, authentication, and authorization.

## Run locally

1. Copy `.env.example` to `.env` and set a private MongoDB URI and a long random `JWT_SECRET`. Do not put backend secrets in frontend `VITE_` variables.
2. Set `FRONTEND_ORIGINS` to the exact browser origin(s), comma-separated. The example includes both localhost forms used by Vite.
3. Install dependencies with `npm install`, then start with `npm start`.

The server listens on `PORT` (3000 by default). The frontend development proxy forwards `/api` requests to this port.

## Deploy to Vercel

Import the GitHub repository as a Node.js/Express project with the repository root as the project root. Vercel runs the exported Express app in `server.js`; database connections are created on demand and reused for warm function instances. Do not configure a custom build command.

Add these values in Vercel Project Settings > Environment Variables for Production (and Preview only if you intend to use preview deployments):

- `MONGODB_URI`: the MongoDB Atlas connection string for the production database.
- `JWT_SECRET`: a long, random secret that is different from any local or development secret.
- `FRONTEND_ORIGINS`: the exact deployed frontend origin, without a trailing slash. This is required for CSRF checks on state-changing requests.
- `AUTH_COOKIE_SAME_SITE=none` when the browser calls this API directly from a separate frontend origin, as with separate Render web services. Production cookies are automatically Secure. Same-origin API proxies can use `lax`.

Set `JWT_EXPIRES_IN` only if you want to override the default `2d`. Never commit these secret values or put them in frontend `VITE_` variables. Redeploy after setting or changing environment variables. A production database must be reachable from Vercel; do not use a localhost MongoDB URI.

## Cookie authentication and CSRF

Login sets a signed JWT in the `campusly_access` HttpOnly cookie; the JWT is not returned in JSON. The frontend sends cookies with Axios credentials and never reads the JWT. `GET /api/auth/me` restores the session, while `POST /api/auth/logout` clears the cookie. Password changes also clear it.

- `JWT_EXPIRES_IN` controls token lifetime using a positive duration such as `2d`; cookie `maxAge` is derived from the same value.
- `AUTH_COOKIE_SAME_SITE` accepts `lax`, `strict`, or `none`. It defaults to `none` in production and `lax` locally; `none` requires a Secure cookie.
- `AUTH_COOKIE_SECURE=true` enables Secure cookies for HTTPS development. Production always uses Secure cookies.
- `AUTH_COOKIE_DOMAIN` is optional and should be set only when sharing the cookie across subdomains.
- State-changing requests require an `Origin` (or, if absent, `Referer`) matching an exact entry in `FRONTEND_ORIGINS`. Configure the real browser origin for same-origin reverse-proxy deployments too.

For local HTTP development, use the Vite `/api` proxy, `SameSite=Lax`, and no cookie domain. For a cross-site frontend/API deployment, configure `SameSite=None`, HTTPS on both sides, Secure cookies, credentialed CORS, and exact frontend origins. Some browsers restrict third-party cookies, so a same-site or same-origin deployment is more reliable. HttpOnly cookies mitigate JavaScript token theft but do not by themselves prevent CSRF; the origin check is applied to state-changing API methods.

`cookie-parser` runs before the API routes so authentication middleware can read the HttpOnly cookie from `req.cookies`. The backend does not accept a Bearer-token or localStorage fallback.

The current data models have no common account-active field. Student enrollment status is not treated as an authentication switch, preserving the existing login policy; deleted accounts and accounts whose role changed are rejected.

## Optional enrollment number index migration

Student self-registration does not request `enrollementNumber`; the field is optional. Its unique index must therefore be sparse so MongoDB only enforces uniqueness for documents that contain a number. The Mongoose schema now declares a sparse unique index.

**The migration is not run automatically. Do not run these commands against production without a backup, a maintenance window, and an approved deployment plan.** First check for duplicate numbers and explicit `null` values in the target database:

```javascript
db.students.aggregate([
  { $match: { enrollementNumber: { $type: "number" } } },
  { $group: { _id: "$enrollementNumber", count: { $sum: 1 }, ids: { $push: "$_id" } } },
  { $match: { count: { $gt: 1 } } }
])

db.students.find(
  { enrollementNumber: { $type: "null" } },
  { _id: 1 }
)
```

Resolve any duplicates or explicit `null` values according to the institution's records before changing the index. During a write-maintenance window, replace the existing single-field unique index (normally named `enrollementNumber_1`) with the sparse unique index:

```javascript
db.students.dropIndex("enrollementNumber_1")
db.students.createIndex(
  { enrollementNumber: 1 },
  { unique: true, sparse: true }
)
```

Confirm the resulting index with `db.students.getIndexes()` before resuming writes. The application code does not execute this migration or modify database records.

## API and access

- `/api/auth`: login, logout, current session, student registration, and own-password change.
- `/api/students`: authenticated student directory and role-limited management.
- `/api/faculty`: public safe directory, plus admin-only management routes.
- `/api/courses`: public safe catalog reads and role-protected management.

Passwords are hashed by Mongoose save hooks. Public faculty and course reads select approved fields; administrative and personal operations use the authenticated JWT role and server middleware.

## Tests

Run isolated tests with `npm test`. These tests mock database model methods and do not write to MongoDB.
