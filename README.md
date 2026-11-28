# Wayfarer AI Travel Planner

Run `npm install` and `npm run dev`, then open the local URL printed by Next.js. The Delhi to Manali sample works with no credentials. Without Supabase, saved trips are stored in the current browser.

For live Places and Gemini, copy `.env.example` to `.env.local` and set the Google Places key, Gemini key, and a Gemini model ID that accepts JSON responses. Keep both API keys on the server. Optionally enable Google Routes API and set GOOGLE_ROUTES_API_KEY for driving and public transit time and distance estimates. Unsupported modes or unavailable routes show planning guidance. Flight schedules, intercity ticket inventory, and live fares are not connected. The plan API returns a budgetSummary for estimated local costs (food, activities, and local transport). Accommodation and intercity fares are excluded.

For account-backed trips, add the Supabase URL and publishable key, apply `supabase/schema.sql` in Supabase, and allow the app origin in the Auth redirect URLs. Existing signed-in sessions can still access account-backed trips. Guests save trips in their browser. Review the upstream API usage policies and configure access controls and quotas before a public deployment.

## Backend routes

- `POST /api/plan` validates trip inputs and generates the itinerary.
- `GET /api/trips` lists trips for the signed-in account.
- `POST /api/trips` validates and saves an itinerary for the signed-in account.

Both trip storage routes verify the Supabase access token and use the signed-in user's database permissions.

## Separate deployments

Deploy the Next.js app to a backend service with Google and Gemini keys plus the Supabase URL and publishable key. Leave WAYFARER_BACKEND_URL unset there. Deploy the same repo to a Next.js-capable frontend service with the Supabase URL and publishable key and set WAYFARER_BACKEND_URL to the backend origin before building. The frontend forwards /api/plan, /api/destinations, /api/trips, and /api/email-itinerary to that origin. Add the deployed frontend /plan URL to the Supabase Auth redirect allowlist.

## Production trip generation

Guests can generate itineraries without an account. In production, each backend process limits generation to five per client per minute and 30 total requests per minute. Configure shared rate limiting and provider quotas for multi-instance use. Guest trips are saved in the current browser.

To deliver itinerary email, configure RESEND_API_KEY, ITINERARY_EMAIL_FROM (a verified sender), and ITINERARY_EMAIL_SECRET (a random server-only secret of at least 32 characters) on the backend. The email route only accepts an itinerary signed by the plan API and limits requests per client and recipient.

## Firebase App Hosting backend

Use a Blaze-enabled Firebase project and Firebase App Hosting with the Next.js source at the repository root. The App Hosting YAML references runtime credentials in Cloud Secret Manager and initially keeps one instance maximum. Configure the Supabase URL and publishable key in the Firebase backend environment. Optional mail credentials can be added there as runtime secrets once a verified sender exists. Leave WAYFARER_BACKEND_URL unset on Firebase. Keep production API calls on the web origin through the Next.js rewrites.

Deploy Firebase first and verify the API routes over HTTPS, including guest generation, unauthenticated storage rejection, and destination lookup. Set WAYFARER_BACKEND_URL on the frontend to the verified Firebase origin, redeploy the frontend, and repeat the tests through the public website. Retire the old Vercel backend after the cutover is verified.

## Render backend

Create a Render Blueprint from the private Wayfarer repository using render.yaml. Paste the provider values into Render's environment settings. The health route checks required configuration without calling paid providers. Add Resend credentials only when a verified sender is available. Leave WAYFARER_BACKEND_URL unset on Render. Free instances sleep when idle, so an initial request can be slow.

Verify /api/health, guest itinerary generation, autocomplete, and signed-out saved-trip protection on Render. Then change WAYFARER_BACKEND_URL on the Vercel frontend to the verified HTTPS Render origin and redeploy it. Confirm the same checks through the website before retiring the old Vercel backend.
