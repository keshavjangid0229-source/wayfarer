import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Musafiri Travels | AI Travel Planner",
  description: "Plan how to get there and what to do each day.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" style={{ backgroundColor: "#202b30" }}><body>{children}</body></html>;
}
