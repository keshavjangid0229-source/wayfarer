import { createHash } from "node:crypto";
import { z } from "zod";
import { emailConfig, readEmailTicket } from "@/lib/itinerary-email";
import { readJson } from "@/lib/request-body";
import { requestClient, requestLimit } from "@/lib/request-limit";

const payload = z.object({ email: z.email().max(254), ticket: z.string().min(1).max(48_000) });
const globalLimit = requestLimit(15, 60_000);
const clientLimit = requestLimit(4, 10 * 60_000);
const recipientLimit = requestLimit(2, 30 * 60_000);

export async function POST(request: Request) {
  const config = emailConfig();
  if (!config) return Response.json({ error: "Email delivery is not configured yet. Your itinerary is available on this page." }, { status: 503 });
  const body = await readJson(request, 50_000);
  if (body.error) return body.error;
  const parsed = payload.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  const itinerary = readEmailTicket(parsed.data.ticket, config.secret);
  if (!itinerary) return Response.json({ error: "This email link has expired. Generate the itinerary again to email it." }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  const recipient = createHash("sha256").update(email).digest("hex");
  const retryAfter = globalLimit("all") || clientLimit(requestClient(request)) || recipientLimit(recipient);
  if (retryAfter) return Response.json(
    { error: "Too many email requests. Please try again later." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + config.key, "Content-Type": "application/json" },
      body: JSON.stringify({ from: config.from, to: [email], ...itinerary }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return Response.json({ sent: true });
    console.warn("wayfarer.email.provider_failed", { status: response.status });
  } catch {
    console.warn("wayfarer.email.provider_unavailable");
  }
  return Response.json({ error: "Could not send the itinerary. Please try again later." }, { status: 502 });
}
