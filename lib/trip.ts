import { tripStyles } from "./trip-styles";
import { z } from "zod";
import type { LandmarkPhoto } from "./landmark-photo";

const numericInput = z.union([z.number(), z.string().trim().regex(/^\d+(?:\.\d+)?$/).transform(Number)]);

export const tripInput = z.object({
  from: z.string().trim().min(2).max(80),
  to: z.string().trim().min(2).max(80),
  style: z.enum(tripStyles).optional(),
  start: z.union([z.literal(""), z.iso.date()]),
  days: numericInput.pipe(z.number().int().min(1).max(10)),
  budget: numericInput.pipe(z.number().positive().max(10000000)),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  travelers: numericInput.pipe(z.number().int().min(1).max(20)),
}).refine(value => value.from.toLowerCase() !== value.to.toLowerCase(), {
  message: "Choose different departure and destination cities.",
});

export const itinerary = z.object({
  days: z.array(z.object({
    morning: z.string().trim().min(1).max(400),
    afternoon: z.string().trim().min(1).max(400),
    evening: z.string().trim().min(1).max(400),
    estimatedCost: z.number().nonnegative().max(10000000).nullable(),
    featuredPlaceId: z.string().min(1).max(200).nullable().optional(),
  })).min(1).max(10),
});

export type TripInput = z.infer<typeof tripInput>;
export type Plan = z.infer<typeof itinerary> & {
  input: TripInput;
  demo: boolean;
  suggested?: boolean;
  dayPhotos?: (LandmarkPhoto | null)[];
  dayGalleries?: LandmarkPhoto[][];
  places: { id: string; name: string; kind: string; rating?: number }[];
  transport: { mode: string; details: string; source?: "google-routes"; durationMinutes?: number; distanceKm?: number }[];
  budgetSummary?: {
    currency: TripInput["currency"];
    estimatedLocalSubtotal: number | null;
    estimatedDays: number;
    status: "over-budget" | "within-local-budget" | "incomplete";
  };
};
