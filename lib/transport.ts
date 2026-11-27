import type { Plan, TripInput } from "@/lib/trip";

type Option = Plan["transport"][number];

const modes = [
  { mode: "Bus", details: "Check operators for direct or connecting services and fares." },
  { mode: "Train", details: "Check rail links and any onward road connection." },
  { mode: "Flight", details: "Check nearby airports and onward transfers." },
  { mode: "Car or cab", details: "Check road directions, tolls and transfer costs." },
];

export function demoTransport(): Option[] {
  return [
    { mode: "Bus", details: "Check overnight services from Delhi to Manali." },
    { mode: "Car or cab", details: "Drive via Chandigarh and Mandi. Road conditions can affect travel time." },
    { mode: "Flight + cab", details: "Check flights to Kullu–Manali Airport (Bhuntar), then book a road transfer." },
  ];
}

async function computeRoute(input: TripInput, key: string, travelMode: "DRIVE" | "TRANSIT"): Promise<Option | null> {
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "routes.distanceMeters,routes.duration",
    },
    body: JSON.stringify({
      origin: { address: input.from },
      destination: { address: input.to },
      travelMode,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const data = await response.json() as { routes?: { distanceMeters?: number; duration?: string }[] };
  const route = data.routes?.[0];
  const duration = route?.duration?.match(/^(\d+(?:\.\d+)?)s$/);
  if (!duration || typeof route?.distanceMeters !== "number" || route.distanceMeters <= 0) return null;
  const minutes = Math.max(1, Math.round(Number(duration[1]) / 60));
  const time = minutes >= 60 ? Math.floor(minutes / 60) + " h " + (minutes % 60) + " min" : minutes + " min";
  const distance = Math.max(1, Math.round(route.distanceMeters / 1000));
  return {
    mode: travelMode === "DRIVE" ? "Car or cab" : "Public transit",
    details: "Route estimate: " + time + " · " + distance + " km. Check schedules and fares for your trip date.",
    source: "google-routes",
    durationMinutes: minutes,
    distanceKm: distance,
  };
}

export async function transportFor(input: TripInput, key?: string): Promise<Option[]> {
  const [drive, transit] = key ? await Promise.all([
    computeRoute(input, key, "DRIVE").catch(() => null),
    computeRoute(input, key, "TRANSIT").catch(() => null),
  ]) : [null, null];

  const guidance = modes
    .filter(option => !drive || option.mode !== drive.mode)
    .map(option => ({ ...option, details: "Option to check: " + option.details }));
  return [...(drive ? [drive] : []), ...(transit ? [transit] : []), ...guidance];
}
