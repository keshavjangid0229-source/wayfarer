import { requestClient, requestLimit } from "./request-limit";
import { createClient } from "@supabase/supabase-js";

const authGlobalLimit = requestLimit(100, 60_000);
const authClientLimit = requestLimit(30, 60_000);

export async function authenticate(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { error: Response.json({ error: "Sign-in is not configured." }, { status: 503 }) };
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]{1,4096})$/i)?.[1];
  if (!token) return { error: Response.json({ error: "Sign in to continue." }, { status: 401 }) };
  const retryAfter = authGlobalLimit("auth") || authClientLimit(requestClient(request));
  if (retryAfter) return { error: Response.json(
    { error: "Too many sign-in verification requests. Try again later." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  ) };
  const db = createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    console.warn("wayfarer.auth.verification_failed", { status: error?.status ?? 401 });
    const unavailable = error?.status === 0 || (error?.status ?? 0) >= 500;
    return { error: Response.json(
      { error: unavailable ? "Sign-in verification is temporarily unavailable." : "Sign in again to continue." },
      { status: unavailable ? 502 : 401 },
    ) };
  }
  return { db, userId: data.user.id };
}
