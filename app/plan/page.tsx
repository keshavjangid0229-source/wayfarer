"use client";

import Link from "next/link";
import Image from "next/image";
import "./planner.css";
import { DayScene } from "./day-scene";
import { itineraryPhotos } from "./itinerary-photos";
import { photoForDestination, type LandmarkPhoto } from "@/lib/landmark-photo";
import { createClient, type Session } from "@supabase/supabase-js";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { tripStyles } from "@/lib/trip-styles";
import type { Plan } from "@/lib/trip";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
type GeneratedPlan = Plan & { emailTicket?: string };
const transportIcons: Record<string, string> = {
  "Car or cab": "M3 17h18v-5l-2-2-2-5H7l-2 5-2 2v5Zm0 0v2m18-2v2M5 10h14M7 14h1m8 0h1",
  Bus: "M5 17h14V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v12Zm0-5h14M5 7h14m-11 7h1m6 0h1M7 17v3m10-3v3",
  Train: "M6 15V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Zm0-5h12m-9 4h1m4 0h1M9 17l-3 4m9-4 3 4",
  Flight: "m22 2-6 20-4-10-10-4 20-6ZM12 12l10-10",
};

type SavedTrip = { id: string; title: string; itinerary: Plan };

export default function PlannerPage() {
  return <Suspense fallback={null}><Planner /></Suspense>;
}

function Planner() {
  const search = useSearchParams();
  const destination = search.get("to")?.trim().slice(0, 80) ?? "";
  const date = search.get("start") ?? "";
  const days = search.get("days") || "3";
  const budget = search.get("budget") || "20000";
  const style = search.get("style") ?? "";
  const tripStyle = tripStyles.find(option => option === style) ?? "";
  const [session, setSession] = useState<Session | null>(null);
  const scenesRef = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [destinationImage, setDestinationImage] = useState<{ destination: string; photo: LandmarkPhoto }>();
  const [saved, setSaved] = useState<SavedTrip[]>([]);
  const [showSaved, setShowSaved] = useState(search.get("saved") === "1");
  const [busy, setBusy] = useState(Boolean(destination) && search.get("saved") !== "1");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [draftEmail, setDraftEmail] = useState("");
  const query = search.toString();
  const [notice, setNotice] = useState("");
  const [tripError, setTripError] = useState("");
  const [showEmail, setShowEmail] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailNotice, setEmailNotice] = useState("");

  useEffect(() => {
    const scenes = scenesRef.current;
    if (!scenes) return;
    const captions = scenes.querySelectorAll(".itinerary-scroll-caption span");
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const index = Number(entry.target.id.slice(4)) - 1;
        captions[index]?.classList.toggle("is-visible", entry.isIntersecting);
      }
    }, { rootMargin: "-44% 0px -55% 0px" });
    scenes.querySelectorAll(".itinerary-day").forEach(day => observer.observe(day));
    return () => observer.disconnect();
  }, [plan, showSaved]);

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

  const generate = useCallback(async (signal?: AbortSignal) => {
    const params = new URLSearchParams(query);
    const input = {
      to: params.get("to")?.trim().slice(0, 80) ?? "",
      from: params.get("from") ?? "Delhi",
      start: params.get("start") ?? "",
      days: params.get("days") || "3",
      budget: params.get("budget") || "20000",
      currency: params.get("currency") || "INR",
      style: tripStyle || undefined,
      travelers: params.get("travelers") || "2",
    };
    setBusy(true);
    setShowEmail(false);
    setEmailNotice("");
    setTripError("");
    setNotice("");
    try {

      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(55_000)]) : AbortSignal.timeout(55_000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "The planner is unavailable. Please try again.");
      if (!Array.isArray(data?.days)) throw new Error("The planner returned an incomplete itinerary. Please try again.");
      if (signal?.aborted) return;
      setPlan(data);
      setShowSaved(false);
    } catch (error) {
      if (signal?.aborted) return;
      setTripError(error instanceof Error && error.name === "TimeoutError"
        ? "The planner took too long to respond. Please try again."
        : error instanceof Error ? error.message : "Could not generate a trip.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, [query, tripStyle, setBusy, setShowEmail, setEmailNotice, setTripError, setNotice, setPlan, setShowSaved]);

  useEffect(() => {
    if (!destination || new URLSearchParams(query).get("saved") === "1") return;
    const controller = new AbortController();
    const frame = requestAnimationFrame(() => { void generate(controller.signal); });
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [destination, generate, query]);

  useEffect(() => {
    if (!plan || plan.days.every((_, index) => itineraryPhotos(plan, index).some(photo => !photo.name.endsWith("· illustrative mountain view")))) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]);
    void photoForDestination(plan.input.to, signal).then(photo => {
      if (photo && !signal.aborted) setDestinationImage({ destination: plan.input.to, photo });
    }).catch(() => {});
    return () => controller.abort();
  }, [plan]);

  const destinationPhoto = destinationImage?.destination === plan?.input.to ? destinationImage?.photo : undefined;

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
    if (!plan) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setDraftEmail("");
    if (!plan.emailTicket) {
      setDraftEmail(email);
      setEmailNotice("Direct delivery is unavailable. You can open an email draft and attach the downloaded PDF.");
      return;
    }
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
      setDraftEmail(email);
      setEmailNotice(error instanceof Error ? error.message : "Could not send the itinerary.");
    } finally {
      setEmailBusy(false);
    }
  }

  async function savePdf() {
    if (!plan) return;
    setPdfBusy(true);
    setNotice("");
    try {
      const { downloadItinerary } = await import("./itinerary-pdf");
      await downloadItinerary(plan, destinationPhoto);
    } catch {
      setNotice("Could not download the PDF. Please try again.");
    } finally { setPdfBusy(false); }
  }

  const editTrip = "/?" + new URLSearchParams(
    Object.entries({ to: destination, from: search.get("from") ?? "", start: date, days, budget, style: tripStyle, travelers: search.get("travelers") ?? "", currency: search.get("currency") ?? "" }).filter(([, value]) => value),
  ).toString() + "#trip-planner";
  const cover = plan?.days.flatMap((_, index) => itineraryPhotos(plan, index, destinationPhoto))[0];
  const money = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="planner-dashboard">
      <header className="planner-top">
        <nav className="wrap" aria-label="Main navigation">
          <Link href="/" className="brand"><Image src="/musafiri/logo.jpeg" width={36} height={36} alt="" /> <span>Musafiri <b>Travels</b></span></Link>
          <button className="quiet" onClick={openSaved}>My trips</button>
        </nav>
      </header>
      <main>
        <div className="wrap itinerary-workspace">
          {(plan || busy || tripError || showSaved) && <Link className="itinerary-back" href={editTrip}>← {destination ? "Edit trip details" : "Plan a trip"}</Link>}
          {busy && <p className="itinerary-state" role="status">Building your day-by-day itinerary…</p>}
          {tripError && <div className="itinerary-state"><p role="alert">{tripError}</p><button className="primary" onClick={() => void generate()}>Try again</button></div>}
          {!busy && !tripError && !plan && !showSaved && <section className="itinerary-start">
            <h1>Your travel itinerary</h1>
            <p>Choose where to go and how long to stay. Your route, daily stops and estimated costs will appear here.</p>
            <Link className="quiet" href={editTrip}>Choose a destination <span aria-hidden="true">→</span></Link>
          </section>}

          {showSaved ? (
            <section className="card results">
              <div className="title"><h2>My trips</h2><button className="quiet" onClick={() => { setShowSaved(false); setNotice(""); }}>Close</button></div>
              {saved.length ? (
                <ul>{saved.map(trip => <li key={trip.id}><button className="quiet" onClick={() => { setPlan(trip.itinerary); setShowSaved(false); setNotice(""); setShowEmail(false); setEmailNotice(""); }}>{trip.title} · {trip.itinerary.input.days} days</button></li>)}</ul>
              ) : <p>Your saved itineraries will appear here. Open an itinerary and choose “Save trip” to keep it.</p>}
            </section>
          ) : plan && (
            <section className="results" id="trip-result" tabIndex={-1} aria-label="Trip itinerary">
              <div className="title planner-result-head">
                <h1>Your itinerary</h1>
                <div className="itinerary-actions">
                  <button className="primary" onClick={savePdf} disabled={pdfBusy}>{pdfBusy ? "Preparing PDF…" : "↓ Download PDF"}</button>
                  <button className="quiet" onClick={saveTrip}>Save trip</button>
                  <button className="quiet" onClick={() => { setShowEmail(!showEmail); setEmailNotice(""); setDraftEmail(""); }} aria-expanded={showEmail}>Email itinerary</button>
                </div>
              </div>
              {showEmail && (
                <form className="signin" onSubmit={emailItinerary}>
                  <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
                  <button className="primary" disabled={emailBusy}>{emailBusy ? "Sending…" : "Send itinerary"}</button>
                </form>
              )}
              {emailNotice && <p className="status" role="status">{emailNotice}</p>}
              {draftEmail && <a className="quiet" href={"mailto:" + encodeURIComponent(draftEmail) + "?subject=" + encodeURIComponent("Musafiri itinerary: " + plan.input.to) + "&body=" + encodeURIComponent("Here is my Musafiri Travels itinerary for " + plan.input.to + ". Please see the attached PDF.")}>Open email draft</a>}
              <div className="itinerary-cover">
                {cover && <Image src={cover.url} alt={cover.name} fill sizes="100vw" unoptimized />}
                <div className="itinerary-cover-copy">
                  <p className="itinerary-kicker">Musafiri Travels · Trip itinerary</p>
                  <h2>{plan.input.to}</h2>
                  <p>{plan.input.from} → {plan.input.to}</p>
                  <p>{plan.input.days} days · {plan.input.travelers} traveller(s) · {money(plan.input.budget, plan.input.currency)} group budget</p>
                  {plan.input.start && <p>Departure · {plan.input.start}</p>}
                </div>
                {cover && <a className="itinerary-cover-credit" href={cover.creditUrl} target="_blank" rel="noreferrer">{cover.name} photo</a>}
              </div>
              {plan.suggested && <p className="demo">Suggested itinerary from local places. AI planning was unavailable.</p>}
              {plan.demo && <p className="demo">Sample itinerary · Delhi to Manali</p>}
              <h3>Getting there</h3>
              <div className="tiles itinerary-transport">
                {plan.transport.map(option => (
                  <article className="card tile" key={option.mode}>
                    <div className="itinerary-transport-heading">
                      <span className="itinerary-mode-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={transportIcons[option.mode] ?? transportIcons.Bus} /></svg></span>
                      <strong>{option.mode}</strong>
                    </div>
                    <p>{option.details}</p>
                  </article>
                ))}
              </div>
              <h3>Day-by-day itinerary</h3>
              <nav className="day-links" aria-label="Itinerary days">
                {plan.days.map((_, index) => <a key={index} href={"#day-" + (index + 1)}>Day {index + 1}</a>)}
              </nav>
              <div className="day-scenes" ref={scenesRef}>
                <div className="itinerary-scroll-caption" aria-hidden="true">
                  {plan.days.map((_, index) => <span key={index}>Day {String(index + 1).padStart(2, "0")} <b> / </b> {plan.input.to}</span>)}
                </div>
                {plan.days.map((day, index) => (
                <DayScene key={index} day={day} index={index} photos={itineraryPhotos(plan, index, destinationPhoto)}
                  cost={day.estimatedCost === null ? undefined : money(day.estimatedCost, plan.input.currency)} />
              ))}</div>
              <h3>Places and restaurants</h3>
              <div className="tiles itinerary-places">
                {plan.places.map(place => {
                  const query = new URLSearchParams({ api: "1", query: place.name + ", " + plan.input.to });
                  if (!plan.demo) query.set("query_place_id", place.id);
                  return (
                    <a className="card tile itinerary-place" key={place.id}
                      href={"https://www.google.com/maps/search/?" + query}
                      target="_blank" rel="noopener noreferrer" aria-label={place.name + " · Open in Google Maps"}>
                      <div className="itinerary-place-heading">
                        <strong>{place.name}</strong>
                        <span className="itinerary-map-arrow" aria-hidden="true">↗</span>
                      </div>
                      <p>{place.kind}{place.rating !== undefined ? " · " + place.rating + " ★" : ""}</p>
                      <span className="itinerary-map-label">Open in Maps</span>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
          {notice && <p className="status" role="status">{notice}</p>}
        </div>
      </main>
    </div>
  );
}
