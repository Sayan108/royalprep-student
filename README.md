# RoyalPrep student

The student React/Vite application, separated from the RoyalPrep monorepo. It uses the RoyalPrep backend; the admin application is a separate project.

## Local development

Use Node 22 or newer.

1. Run `npm ci`.
2. Run the backend on `http://localhost:4000`.
3. Run `npm run dev`. The app listens on `http://127.0.0.1:5173` and proxies `/api` to the local backend.

Run `npm test` for API client tests and `npm run build` to type-check and build to `dist`. The public settings are in `src/shared/config/index.ts`; enable `chapterNotesEnabled` only when the backend's chapter notes feature is enabled.

The student workspace uses the existing Express API. Apply backend migrations 017 and 018 before deploying the matching API and student builds. They add saved questions and persistent daily challenge deadlines and scores.

The source is organized into `app`, page slices in `pages`, reusable `widgets`, domain types in `entities`, and `shared` API, assets, UI and styles. Axios handles API requests. Redux Persist stores a bounded cache of selected public catalogs and student chapter, revision and progress reads in browser local storage. Responses are fresh for one minute and can be used on network failure for up to seven days. Student cache entries are tied to the signed-in account and a hash of the current session token, and are cleared on sign-out, account deactivation or session expiry; the token itself remains in session storage. Student writes invalidate cached student reads. Live attempts, payments, session responses and other non-allowlisted requests are not cached.

Offline access to protected pages requires an existing session token and a successful server verification within the previous seven days. A revoked session may therefore remain usable offline until that period expires; online verification or a 401 clears access. Cached student content is stored unencrypted on the device, so sign out on shared devices. The app does not cache its own assets for offline installation, and uncached pages or data still need a network connection.

The app bundles Inter for body text, Source Serif 4 for headings, and Cormorant Garamond for branding, so the fonts work without a font CDN. Embedded documents retain their own styling and sandbox policy.

## Android

Run `npm run mobile:apk` to build the Capacitor debug APK. Android Back navigates to the previous in-app screen, or to the appropriate home screen when there is no in-app history. On the public home or student dashboard, it asks for confirmation before exiting.

## Vercel

Import this repository as a Vite project with the repository root as the project root, `npm ci` as the install command, `npm run build` as the build command, and `dist` as the output directory. Staging and production builds use the hosted API origin in `src/shared/config/index.ts`; no frontend environment variables are required. Change the origin in code and redeploy if the backend URL changes. `vercel.json` provides the SPA fallback. Frontend configuration is public; do not put secrets in it.

Sign-in is development-only until production authentication is implemented. Do not expose the backend's console verification service publicly or use it with real users' data.
