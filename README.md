# Wayfarer AI Travel Planner

Run `npm install` and `npm run dev`, then open the local URL printed by Next.js. The Delhi to Manali sample works with no credentials. Without Supabase, saved trips are stored in the current browser.

For live Places and Gemini, copy `.env.example` to `.env.local` and set the Google Places key, Gemini key, and a Gemini model ID that accepts JSON responses. Keep both API keys on the server. Optionally enable Google Routes API and set GOOGLE_ROUTES_API_KEY for driving and public transit time and distance estimates. Unsupported modes or unavailable routes show planning guidance. Flight schedules, intercity ticket inventory, and live fares are not connected. The plan API returns a budgetSummary for estimated local costs (food, activities, and local transport). Accommodation and intercity fares are excluded.

For account-backed trips, add the Supabase URL and publishable key, apply `supabase/schema.sql` in Supabase, and allow the app origin in the Auth redirect URLs. Sign-in uses email links. Review the upstream API usage policies and configure access controls and quotas before a public deployment.

## Backend routes

- `POST /api/plan` validates trip inputs and generates the itinerary.
- `GET /api/trips` lists trips for the signed-in account.
- `POST /api/trips` validates and saves an itinerary for the signed-in account.

Both trip storage routes verify the Supabase access token and use the signed-in user's database permissions.

## Separate deployments

Deploy the Next.js app to a backend service with Google and Gemini keys plus the Supabase URL and publishable key. Leave WAYFARER_BACKEND_URL unset there. Deploy the same repo to a Next.js-capable frontend service with the Supabase URL and publishable key and set WAYFARER_BACKEND_URL to the backend origin before building. The frontend forwards /api/plan and /api/trips to that origin. Add the deployed frontend /plan URL to the Supabase Auth redirect allowlist.

## Production trip generation

Live itinerary requests require a Supabase sign-in in production. The local development server supports signed-out testing. Each backend process limits paid generation to five requests per account per minute. For a multi-instance or public launch, configure shared rate limiting at the hosting layer and set provider quotas. Set the Supabase redirect allowlist to the frontend's exact /plan URL and use HTTPS on public deployments.
