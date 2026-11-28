import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "./globals.css";
import { ScrollMotion } from "./scroll-motion";

export const metadata: Metadata = {
  title: "Musafiri Travels | AI Travel Planner",
  description: "Plan how to get there and what to do each day.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ScrollMotion />{children}</body></html>;
}
