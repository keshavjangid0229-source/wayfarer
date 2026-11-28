"use client";

import Link from "next/link";
import Image from "next/image";
import "./planner.css";
import { DayScene } from "./day-scene";
import { DestinationSearch } from "./destination-search";
import { createClient, type Session } from "@supabase/supabase-js";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import type { Plan } from "@/lib/trip";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
type GeneratedPlan = Plan & { emailTicket?: string };
type SavedTrip = { id: string; title: string; itinerary: Plan };

export default function PlannerPage() {
  return <Suspense fallback={null}><Planner /></Suspense>;
}

function Planner() {
  const search = useSearchParams();
  const destination = search.get("to")?.trim().slice(0, 80) ?? "";
  const date = search.get("start") ?? "";
  const days = Number(search.get("days"));
  const budget = Number(search.get("budget"));
  const style = search.get("style") ?? "";
  const tripStyle = ["Adventure", "Nature", "Photography", "Trekking", "Spiritual", "Weekend", "Family", "Luxury"].includes(style) ? style : "";
  const [session, setSession] = useState<Session | null>(null);
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [saved, setSaved] = useState<SavedTrip[]>([]);
  const [showSaved, setShowSaved] = useState(search.get("saved") === "1");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [tripError, setTripError] = useState("");
  const [showEmail, setShowEmail] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailNotice, setEmailNotice] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setSaved(JSON.parse(localStorage.getItem("wayfarer-trips") ?? "[]")); }
      catch { setSaved([]); }
    });
    const auth = supabase?.auth.onAuthStateChange((_, value) => setSession(value));
    return () => {
      cancelAnimationFrame(frame);
      auth?.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!plan || showSaved) return;
    const frame = requestAnimationFrame(() => {
      const result = document.getElementById("trip-result");
      result?.focus({ preventScroll: true });
      result?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [plan, showSaved]);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const destination = String(fields.get("to") ?? "").trim();
    if (!destination) {
      setTripError("Enter a destination in the To field, for example Manali or Jaipur.");
      event.currentTarget.querySelector<HTMLInputElement>('input[name="to"]')?.focus();
      return;
    }
    setBusy(true);
    setShowEmail(false);
    setEmailNotice("");
    setTripError("");
    setNotice("");
    try {
      const input = Object.fromEntries(fields);
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "The planner is unavailable. Please try again.");
      if (!Array.isArray(data?.days)) throw new Error("The planner returned an incomplete itinerary. Please try again.");
      setPlan(data);
      setShowSaved(false);
    } catch (error) {
      setTripError(error instanceof Error && error.name === "TimeoutError"
        ? "The planner took too long to respond. Please try again."
        : error instanceof Error ? error.message : "Could not generate a trip.");
    } finally { setBusy(false); }
  }

  async function openSaved() {
    setNotice("");
    setShowSaved(true);
    if (!supabase || !session) return;
    try {
      const response = await fetch("/api/trips", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSaved(data);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load your trips.");
    }
  }

  async function saveTrip() {
    if (!plan) return;
    setNotice("");
    const title = plan.input.from + " to " + plan.input.to;
    if (supabase && session) {
      try {
        const response = await fetch("/api/trips", {
          method: "POST",
          headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
          body: JSON.stringify(plan),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setNotice("Trip saved.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Could not save your trip.");
      }
      return;
    }
    const itinerary = { ...plan };
    delete itinerary.emailTicket;
    const next = [{ id: crypto.randomUUID(), title, itinerary }, ...saved];
    try {
      localStorage.setItem("wayfarer-trips", JSON.stringify(next));
      setSaved(next);
      setNotice("Trip saved on this device.");
    } catch { setNotice("This browser could not save the trip."); }
  }

  async function emailItinerary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan?.emailTicket) {
      setEmailNotice("Email delivery is unavailable for this itinerary. Try generating a new plan when email is configured.");
      return;
    }
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setEmailBusy(true);
    setEmailNotice("");
    try {
      const response = await fetch("/api/email-itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ticket: plan.emailTicket }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not send the itinerary.");
      setEmailNotice("Your itinerary was sent. Check your inbox.");
      setShowEmail(false);
    } catch (error) {
      setEmailNotice(error instanceof Error ? error.message : "Could not send the itinerary.");
    } finally {
      setEmailBusy(false);
    }
  }

  const money = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="planner-dashboard">
      <header className="planner-top">
        <nav className="wrap" aria-label="Main navigation">
          <Link href="/" className="brand"><span aria-hidden="true">✦</span> Wayfarer</Link>
          <button className="quiet" onClick={openSaved}>My trips</button>
        </nav>
      </header>
      <main>
        <section className="wrap planner-cover" aria-labelledby="planner-title">
          <Image src="/trailer-days.jpg" alt="" fill priority sizes="(max-width: 760px) 100vw, 1120px" />
          <div className="planner-cover-copy">
            <h1 id="planner-title">Plan your trip.</h1>
            <p>Find the best way to get there and see what each day could look like.</p>
          </div>
        </section>
        <div className="wrap planner-workspace">
          <form className="planner card" onSubmit={generate} aria-label="Trip details">
            <fieldset className="planner-route">
              <legend>Route</legend>
              <div className="planner-route-fields">
                <label>From<input name="from" defaultValue="Delhi" required maxLength={80} /></label>
                <DestinationSearch key={destination} initialValue={destination} />
              </div>
            </fieldset>
            <fieldset className="planner-preferences">
              <legend>Trip details</legend>
              {tripStyle && <p>Trip style: {tripStyle}</p>}
              <div className="planner-detail-fields">
                <label>Start date <span>(optional)</span><input name="start" type="date" defaultValue={/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ""} /></label>
                <label>Days<input name="days" type="number" min="1" max="10" defaultValue={Number.isInteger(days) && days >= 1 && days <= 10 ? days : 3} required /></label>
                <label>Travellers<input name="travelers" type="number" min="1" max="20" defaultValue="2" required /></label>
                <label>Total budget<input name="budget" type="number" min="1" max="10000000" defaultValue={Number.isFinite(budget) && budget >= 1 && budget <= 10000000 ? budget : 20000} required /></label>
                <label>Currency<select name="currency"><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
              </div>
            </fieldset>
            <div className="planner-submit">
              {busy && <p className="status" role="status">Finding places and building your day-by-day itinerary…</p>}
              {tripError && <p className="status" role="alert">{tripError}</p>}
              <button className="primary" disabled={busy}>{busy ? "Planning…" : "Generate itinerary"}</button>
            </div>
          </form>

          {showSaved ? (
            <section className="card results">
              <div className="title"><h2>My trips</h2><button className="quiet" onClick={() => { setShowSaved(false); setNotice(""); }}>Close</button></div>
              {saved.length ? (
                <ul>{saved.map(trip => <li key={trip.id}><button className="quiet" onClick={() => { setPlan(trip.itinerary); setShowSaved(false); setNotice(""); setShowEmail(false); setEmailNotice(""); }}>{trip.title} · {trip.itinerary.input.days} days</button></li>)}</ul>
              ) : <p>No saved trips yet.</p>}
            </section>
          ) : plan && (
            <section className="results" id="trip-result" tabIndex={-1} aria-label="Trip itinerary">
              <div className="title planner-result-head">
                <div><h2>{plan.input.from} to {plan.input.to}</h2><p>{plan.input.days} days · {plan.input.travelers} traveller(s) · {money(plan.input.budget, plan.input.currency)} group budget</p></div>
                <div className="itinerary-actions">
                  <button className="quiet" onClick={saveTrip}>Save trip</button>
                  <button className="quiet" onClick={() => { setShowEmail(!showEmail); setEmailNotice(""); }} aria-expanded={showEmail}>Email itinerary</button>
                </div>
              </div>
              {showEmail && (
                <form className="signin" onSubmit={emailItinerary}>
                  <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
                  <button className="primary" disabled={emailBusy}>{emailBusy ? "Sending…" : "Send itinerary"}</button>
                </form>
              )}
              {emailNotice && <p className="status" role="status">{emailNotice}</p>}
              {plan.suggested && <p className="demo">Suggested itinerary from local places. AI planning was unavailable.</p>}
              {plan.demo && <p className="demo">Sample itinerary · Delhi to Manali</p>}
              <h3>Getting there</h3>
              <div className="tiles">{plan.transport.map(option => <article className="card tile" key={option.mode}><strong>{option.mode}</strong><p>{option.details}</p></article>)}</div>
              <h3>Day-by-day itinerary</h3>
              <nav className="day-links" aria-label="Itinerary days">
                {plan.days.map((_, index) => <a key={index} href={"#day-" + (index + 1)}>Day {index + 1}</a>)}
              </nav>
              <div className="day-scenes">{plan.days.map((day, index) => (
                <DayScene key={index} day={day} index={index} sample={plan.demo} destination={plan.input.to} photo={plan.dayPhotos?.[index]} additionalPhotos={plan.dayGalleries?.[index]}
                  cost={day.estimatedCost === null ? undefined : money(day.estimatedCost, plan.input.currency)} />
              ))}</div>
              <h3>Places and restaurants</h3>
              <div className="tiles">{plan.places.map(place => <article className="card tile" key={place.id}><strong>{place.name}</strong><p>{place.kind}{place.rating !== undefined ? " · " + place.rating + " ★" : ""}</p></article>)}</div>
            </section>
          )}
          {notice && <p className="status" role="status">{notice}</p>}
        </div>
      </main>
    </div>
  );
}
