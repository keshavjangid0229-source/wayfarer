"use client";

import Link from "next/link";
import { DayScene } from "./day-scene";
import { DestinationSearch } from "./destination-search";
import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import type { Plan } from "@/lib/trip";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
type SavedTrip = { id: string; title: string; itinerary: Plan };

export default function Planner() {
  const [session, setSession] = useState<Session | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saved, setSaved] = useState<SavedTrip[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [tripError, setTripError] = useState("");

  useEffect(() => {
    if (!supabase) {
      try { setSaved(JSON.parse(localStorage.getItem("wayfarer-trips") ?? "[]")); }
      catch { setSaved([]); }
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((_, value) => setSession(value));
    return () => data.subscription.unsubscribe();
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
    setTripError("");
    setNotice("");
    try {
      const input = Object.fromEntries(fields);
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: "Bearer " + session.access_token } : {}),
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401 && supabase) {
        setShowSaved(true);
        setNotice("Sign in to generate a trip, then submit the form again.");
        requestAnimationFrame(() => document.getElementById("planner-sign-in")?.focus());
        return;
      }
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
    if (supabase) {
      if (!session) { await openSaved(); return; }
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
    const next = [{ id: crypto.randomUUID(), title, itinerary: plan }, ...saved];
    try {
      localStorage.setItem("wayfarer-trips", JSON.stringify(next));
      setSaved(next);
      setNotice("Trip saved on this device.");
    } catch { setNotice("This browser could not save the trip."); }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const result = await supabase?.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + "/plan" } });
    setNotice(result?.error?.message ?? "Check your email for the sign-in link.");
  }

  const money = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

  return (
    <>
      <header className="planner-nav"><nav className="wrap"><Link href="/" className="brand"><span>✦</span> Wayfarer</Link><button className="quiet" onClick={openSaved}>My trips</button></nav></header>
      <main>
        <section className="planner-intro">
          <div className="wrap">
            <p className="eyebrow">WAYFARER</p>
            <h1>Plan your trip<span>.</span></h1>
            <p>Enter your destination and press Enter to see your itinerary.</p>
          </div>
        </section>
        <div className="wrap content">
          <form className="planner card" onSubmit={generate} aria-label="Trip details">
            <div className="fields">
              <label>From<input name="from" defaultValue="Delhi" required maxLength={80} /></label>
              <DestinationSearch />
              <label>Start date <span>(optional)</span><input name="start" type="date" /></label>
              <label>Days<input name="days" type="number" min="1" max="10" defaultValue="3" required /></label>
              <label>Travellers<input name="travelers" type="number" min="1" max="20" defaultValue="2" required /></label>
              <label>Total budget<input name="budget" type="number" min="1" max="10000000" defaultValue="20000" required /></label>
              <label>Currency<select name="currency"><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
              <button className="primary" disabled={busy}>{busy ? "Planning…" : "Generate itinerary"}</button>
            </div>
            {busy && <p className="status" role="status">Finding places and building your day-by-day itinerary…</p>}
            {tripError && <p className="status" role="alert">{tripError}</p>}
          </form>

          {showSaved ? (
            <section className="card results">
              <div className="title"><h2>My trips</h2><button className="quiet" onClick={() => { setShowSaved(false); setNotice(""); }}>Close</button></div>
              {supabase && !session ? (
                <form className="signin" onSubmit={signIn}><label>Email<input id="planner-sign-in" name="email" type="email" required /></label><button className="primary">Send sign-in link</button></form>
              ) : saved.length ? (
                <ul>{saved.map(trip => <li key={trip.id}><button className="quiet" onClick={() => { setPlan(trip.itinerary); setShowSaved(false); setNotice(""); }}>{trip.title} · {trip.itinerary.input.days} days</button></li>)}</ul>
              ) : <p>No saved trips yet.</p>}
            </section>
          ) : plan && (
            <section className="results" id="trip-result" tabIndex={-1} aria-label="Trip itinerary">
              <div className="title">
                <div><h2>{plan.input.from} to {plan.input.to}</h2><p>{plan.input.days} days · {plan.input.travelers} traveller(s) · {money(plan.input.budget, plan.input.currency)} group budget</p></div>
                <button className="quiet" onClick={saveTrip}>Save trip</button>
              </div>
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
    </>
  );
}
