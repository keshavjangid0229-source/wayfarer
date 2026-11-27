import { landmarkPhoto } from "@/lib/landmark-photo";
import { authenticate } from "@/lib/server-auth";
import { readJson } from "@/lib/request-body";
import { z } from "zod";
import { itinerary, tripInput } from "@/lib/trip";

const savedPlan = itinerary.extend({
  input: tripInput,
  demo: z.boolean(),
  suggested: z.boolean().optional(),
  dayGalleries: z.array(z.array(landmarkPhoto).max(3)).max(10).optional(),
  dayPhotos: z.array(landmarkPhoto.nullable()).max(10).optional(),
  places: z.array(z.object({
    id: z.string().min(1).max(200),
    name: z.string().min(1).max(300),
    kind: z.string().min(1).max(50),
    rating: z.number().min(0).max(5).optional(),
  })).max(30),
  transport: z.array(z.object({
    mode: z.string().min(1).max(80),
    details: z.string().min(1).max(600),
    source: z.literal("google-routes").optional(),
    durationMinutes: z.number().int().positive().optional(),
    distanceKm: z.number().int().positive().optional(),
  })).max(12),
  budgetSummary: z.object({
    currency: z.enum(["INR", "USD", "EUR", "GBP"]),
    estimatedLocalSubtotal: z.number().nonnegative().nullable(),
    estimatedDays: z.number().int().min(0).max(10),
    status: z.enum(["over-budget", "within-local-budget", "incomplete"]),
  }).optional(),
}).refine(plan => plan.days.length === plan.input.days && (!plan.dayPhotos || plan.dayPhotos.length === plan.days.length) && (!plan.dayGalleries || plan.dayGalleries.length === plan.days.length));

export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (auth.error) return auth.error;
  const { data, error } = await auth.db.from("trips")
    .select("id,title,itinerary")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false });
  if (error) return Response.json({ error: "Could not load your trips." }, { status: 502 });
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (auth.error) return auth.error;
  const body = await readJson(request, 64 * 1024);
  if (body.error) return body.error;
  const parsed = savedPlan.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: "Invalid saved itinerary." }, { status: 400 });
  const plan = parsed.data;
  const title = plan.input.from + " to " + plan.input.to;
  const { data, error } = await auth.db.from("trips").insert({
    user_id: auth.userId,
    title,
    itinerary: plan,
  }).select("id,title,itinerary").single();
  if (error) return Response.json({ error: "Could not save your trip." }, { status: 502 });
  return Response.json(data, { status: 201 });
}
