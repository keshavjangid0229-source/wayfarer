import { createHmac, timingSafeEqual } from "node:crypto";
import type { Plan } from "./trip";

export function emailConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.ITINERARY_EMAIL_FROM?.trim();
  const secret = process.env.ITINERARY_EMAIL_SECRET?.trim();
  return key && from && secret && secret.length >= 32 ? { key, from, secret } : null;
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function makeEmailTicket(plan: Plan) {
  const config = emailConfig();
  if (!config) return;
  const { input } = plan;
  const subject = ("Your Wayfarer itinerary: " + input.from + " to " + input.to).replace(/[\r\n]+/g, " ");
  const text = [
    subject,
    input.days + " day(s) · " + input.travelers + " traveller(s) · " + input.currency + " " + input.budget + " group budget",
    ...(input.start ? ["Start date: " + input.start] : []),
    "Getting there",
    ...plan.transport.map(option => option.mode + ": " + option.details),
    ...plan.days.map((day, index) => [
      "Day " + (index + 1), "Morning: " + day.morning,
      "Afternoon: " + day.afternoon, "Evening: " + day.evening,
      ...(day.estimatedCost === null ? [] : ["Estimated local cost: " + input.currency + " " + day.estimatedCost]),
    ].join("\n")),
    "You received this email because your address was entered in Wayfarer's Email itinerary form.",
  ].join("\n\n");
  const payload = Buffer.from(JSON.stringify({ subject, text, expires: Date.now() + 60 * 60_000 })).toString("base64url");
  return payload + "." + sign(payload, config.secret);
}

export function readEmailTicket(ticket: string, secret: string) {
  const [payload, signature, extra] = ticket.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof data.subject === "string" && typeof data.text === "string" &&
      typeof data.expires === "number" && data.expires > Date.now()
      ? { subject: data.subject as string, text: data.text as string }
      : null;
  } catch {
    return null;
  }
}
