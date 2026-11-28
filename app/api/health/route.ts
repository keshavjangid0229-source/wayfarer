import { connection } from "next/server";

export async function GET() {
  await connection();
  const ready = Boolean(
    process.env.GOOGLE_PLACES_API_KEY?.trim() &&
    process.env.GEMINI_API_KEY?.trim() &&
    process.env.GEMINI_MODEL?.trim(),
  );
  return Response.json({ status: ready ? "ready" : "unavailable" }, { status: ready ? 200 : 503 });
}
