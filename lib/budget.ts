import type { Plan, TripInput } from "@/lib/trip";

export function budgetSummary(input: TripInput, days: Plan["days"]): NonNullable<Plan["budgetSummary"]> {
  const knownCosts = days.flatMap(day => day.estimatedCost === null ? [] : [day.estimatedCost]);
  const subtotal = Math.round(knownCosts.reduce((sum, cost) => sum + cost, 0) * 100) / 100;
  return {
    currency: input.currency,
    estimatedLocalSubtotal: knownCosts.length ? subtotal : null,
    estimatedDays: knownCosts.length,
    status: subtotal > input.budget ? "over-budget" : knownCosts.length === days.length ? "within-local-budget" : "incomplete",
  };
}
