"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import type { Plan } from "@/lib/trip";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
type SavedTrip = { id: string; title: string; itinerary: Plan };

export default function Home() {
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

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setTripError("");
    setNotice("");
    try {
      const input = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/plan", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPlan(data);
      setShowSaved(false);
    } catch (error) {
      setTripError(error instanceof Error ? error.message : "Could not generate a trip.");
    } finally { setBusy(false); }
  }

  async function openSaved() {
    setNotice("");
    setShowSaved(true);
    if (!supabase || !session) return;
    const { data, error } = await supabase.from("trips").select("id,title,itinerary").order("created_at", { ascending: false });
    if (error) setNotice(error.message);
    else setSaved(data);
  }

  async function saveTrip() {
    if (!plan) return;
    setNotice("");
    const title = plan.input.from + " to " + plan.input.to;
    if (supabase) {
      if (!session) { await openSaved(); return; }
      const { error } = await supabase.from("trips").insert({ title, itinerary: plan });
      setNotice(error?.message ?? "Trip saved.");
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
    const result = await supabase?.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    setNotice(result?.error?.message ?? "Check your email for the sign-in link.");
  }

  const money = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

  return (
    <>
      <header><nav className="wrap"><a href="/" className="brand"><span>✦</span> Wayfarer</a><button className="quiet" onClick={openSaved}>My trips</button></nav></header>
      <main>
        <section className="hero">
          <div className="wrap intro">
            <h1>The next trip<br />starts here.</h1>
            <p>Find ways to get there, places worth visiting, and a day-by-day plan for your trip.</p>
          </div>
        </section>

        <div className="wrap content">
          <form className="planner card" onSubmit={generate}>
            <h2>Plan a trip</h2>
            <div className="fields">
              <label>From<input name="from" defaultValue="Delhi" required maxLength={80} /></label>
              <label>To<input name="to" defaultValue="Manali" required maxLength={80} /></label>
              <label>Start date <span>(optional)</span><input name="start" type="date" /></label>
              <label>Days<input name="days" type="number" min="1" max="10" defaultValue="3" required /></label>
              <label>Travellers<input name="travelers" type="number" min="1" max="20" defaultValue="2" required /></label>
              <label>Total budget<input name="budget" type="number" min="1" max="10000000" defaultValue="20000" required /></label>
              <label>Currency<select name="currency"><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
              <button className="primary" disabled={busy}>{busy ? "Planning…" : "Generate itinerary"}</button>
            </div>
            {tripError && <p className="status" role="alert">{tripError}</p>}
          </form>

          {showSaved ? (
            <section className="card results">
              <div className="title"><h2>My trips</h2><button className="quiet" onClick={() => { setShowSaved(false); setNotice(""); }}>Close</button></div>
              {supabase && !session ? (
                <form className="signin" onSubmit={signIn}><label>Email<input name="email" type="email" required /></label><button className="primary">Send sign-in link</button></form>
              ) : saved.length ? (
                <ul>{saved.map(trip => <li key={trip.id}><button className="quiet" onClick={() => { setPlan(trip.itinerary); setShowSaved(false); setNotice(""); }}>{trip.title} · {trip.itinerary.input.days} days</button></li>)}</ul>
              ) : <p>No saved trips yet.</p>}
            </section>
          ) : plan && (
            <section className="results">
              <div className="title">
                <div><h2>{plan.input.from} to {plan.input.to}</h2><p>{plan.input.days} days · {plan.input.travelers} traveller(s) · {money(plan.input.budget, plan.input.currency)} group budget</p></div>
                <button className="quiet" onClick={saveTrip}>Save trip</button>
              </div>
              {plan.demo && <p className="demo">Sample itinerary · Delhi to Manali</p>}
              <h3>Getting there</h3>
              <div className="tiles">{plan.transport.map(option => <article className="card tile" key={option.mode}><strong>{option.mode}</strong><p>{option.details}</p></article>)}</div>
              <h3>Day-by-day itinerary</h3>
              <div className="tiles">{plan.days.map((day, index) => (
                <article className="card tile" key={index}><h4>Day {index + 1}</h4><dl>
                  <dt>Morning</dt><dd>{day.morning}</dd><dt>Afternoon</dt><dd>{day.afternoon}</dd><dt>Evening</dt><dd>{day.evening}</dd>
                </dl>{day.estimatedCost !== null && <p>Estimated local cost · {money(day.estimatedCost, plan.input.currency)}</p>}</article>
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
