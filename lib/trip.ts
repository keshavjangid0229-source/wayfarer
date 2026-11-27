import { z } from "zod";

export const tripInput = z.object({
  from: z.string().trim().min(2).max(80),
  to: z.string().trim().min(2).max(80),
  start: z.union([z.literal(""), z.iso.date()]),
  days: z.coerce.number().int().min(1).max(10),
  budget: z.coerce.number().positive().max(10000000),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  travelers: z.coerce.number().int().min(1).max(20),
}).refine(value => value.from.toLowerCase() !== value.to.toLowerCase(), {
  message: "Choose different departure and destination cities.",
});

export const itinerary = z.object({
  days: z.array(z.object({
    morning: z.string(),
    afternoon: z.string(),
    evening: z.string(),
    estimatedCost: z.number().nonnegative().nullable(),
  })),
});

export type TripInput = z.infer<typeof tripInput>;
export type Plan = z.infer<typeof itinerary> & {
  input: TripInput;
  demo: boolean;
  places: { id: string; name: string; kind: string; rating?: number }[];
  transport: { mode: string; details: string }[];
};
