import Image from "next/image";
import Link from "next/link";
import { DestinationSearch } from "./plan/destination-search";
import { ExploreDestinations } from "./explore-destinations";
import "./explore.css";

export default function Home() {
  return (
    <main className="explore-home" id="home">
      <div className="explore-background" aria-hidden="true">
        <Image src="/explore/valley.webp" alt="" fill priority sizes="100vw" />
      </div>
      <header className="explore-shell explore-header">
        <Link href="/" className="explore-brand">
          <svg aria-hidden="true" width="35" height="29" viewBox="0 0 35 29" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"><path d="m2 25 8-13 4 5L22 4l11 21M19 9l3 4 3-3" /></svg>
          <span>Way<b>farer</b></span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/" aria-current="page">Home</Link>
          <a href="#explore">Explore</a>
          <Link href="/plan">Plan Trip</Link>
          <a href="#destinations">Destinations</a>
          <Link href="/plan?saved=1">My Trips</Link>
        </nav>
        <Link className="explore-profile" aria-label="Open My Trips" href="/plan?saved=1">
          <Image src="/explore/poon-hill.webp" alt="" fill sizes="42px" />
        </Link>
      </header>

      <section className="explore-shell explore-hero" aria-labelledby="home-title">
        <p className="explore-kicker">Plan · Explore · Travel</p>
        <h1 id="home-title">Your Next Trip,<br /><em>Perfectly Planned</em></h1>
        <p className="explore-description">AI-powered trip planning, curated destinations, personalized itineraries, and smart budget planning – all in one place.</p>
        <div className="explore-actions">
          <Link className="explore-primary" href="/plan"><span aria-hidden="true">✦</span> Plan a Trip <span aria-hidden="true">→</span></Link>
          <a className="explore-secondary" href="#how-it-works"><span aria-hidden="true">▷</span> How It Works</a>
        </div>
      </section>

      <div className="explore-shell">
        <form className="explore-form" action="/plan" method="get" aria-label="Start planning a trip">
          <div className="explore-field"><span aria-hidden="true">⌖</span><DestinationSearch label="Destination" /></div>
          <div className="explore-field"><span aria-hidden="true">▦</span><label>Travel Dates<input aria-label="Travel start date" type="date" name="start" /></label></div>
          <div className="explore-field"><span aria-hidden="true">₹</span><label>Budget<input type="number" name="budget" min="1" max="10000000" placeholder="Any budget (₹)" /></label></div>
          <div className="explore-field"><span aria-hidden="true">△</span><label>Trip Style<select name="style" defaultValue="Adventure">
            <option>Adventure</option><option>Nature</option><option>Photography</option><option>Trekking</option>
            <option>Spiritual</option><option>Weekend</option><option>Family</option><option>Luxury</option>
          </select></label></div>
          <button className="explore-primary"><span aria-hidden="true">⌕</span> Plan My Trip</button>
        </form>
        <ExploreDestinations />
        <section className="explore-guide" id="how-it-works">
          <h2>How It Works</h2>
          <p>Choose a destination, add your trip details, then generate a day-by-day itinerary.</p>
          <Link className="explore-primary" href="/plan">Plan a Trip <span aria-hidden="true">→</span></Link>
        </section>
      </div>
    </main>
  );
}
