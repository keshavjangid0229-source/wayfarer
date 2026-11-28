"use client";

import { useSearchParams } from "next/navigation";
import { DestinationSearch } from "./plan/destination-search";

const styles = ["Adventure", "Nature", "Photography", "Trekking", "Spiritual", "Weekend", "Family", "Luxury"];

function FieldIcon({ path }: { path: string }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

export function LandingPlanner() {
  const params = useSearchParams();
  return (
    <form className="explore-form" id="trip-planner" action="/plan" method="get" aria-label="Start planning a trip" key={params.toString()}>
      <div className="explore-field"><FieldIcon path="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z" /><DestinationSearch label="Destination" initialValue={params.get("to") ?? ""} placeholder="Where are you going?" required /></div>
      <div className="explore-field"><FieldIcon path="M3 5h18v16H3zM7 3v4m10-4v4M3 10h18" /><label>Departure date<input aria-label="Travel start date" type="date" name="start" defaultValue={params.get("start") ?? ""} /></label></div>
      <div className="explore-field"><FieldIcon path="M3 6h18v13H3zM3 10h18m-5 5h2" /><label>Trip budget<input type="number" name="budget" min="1" max="10000000" defaultValue={params.get("budget") ?? "20000"} required /></label></div>
      <div className="explore-field"><FieldIcon path="m2 19 7-11 4 6 3-10 6 15H2Z" /><label>Trip style<select name="style" defaultValue={params.get("style") ?? "Adventure"}>{styles.map(style => <option key={style}>{style}</option>)}</select></label></div>
      <button className="explore-primary"><FieldIcon path="m21 3-7 18-3-8-8-3 18-7Zm-10 10 5-5" /> Plan My Trip</button>
      <details className="explore-trip-options"><summary>Trip details</summary><div className="explore-trip-details">
        <label>Starting city<input name="from" defaultValue={params.get("from") ?? "Delhi"} minLength={2} maxLength={80} required /></label>
        <label>Days<input name="days" type="number" min="1" max="10" defaultValue={params.get("days") ?? "3"} required /></label>
        <label>Travellers<input name="travelers" type="number" min="1" max="20" defaultValue={params.get("travelers") ?? "2"} required /></label>
        <label>Currency<select name="currency" defaultValue={params.get("currency") ?? "INR"}><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
      </div></details>
    </form>
  );
}
