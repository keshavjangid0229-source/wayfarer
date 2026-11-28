import Image from "next/image";
import Link from "next/link";
import { DestinationSearch } from "./plan/destination-search";
import { ExploreDestinations } from "./explore-destinations";
import "./explore.css";

export default function Home() {
  return (
    <main className="explore-home" id="home">
      <div className="explore-background" aria-hidden="true">
        <Image src="/musafiri/valley-hero.webp" alt="" fill priority quality={90} sizes="(max-width: 1100px) 1100px, 100vw" />
      </div>
<header className="explore-shell explore-header">
        <Link href="/" className="explore-brand">
          <Image src="/musafiri/logo.jpeg" width={40} height={40} alt="" priority />
          <span>Musafiri <b>Travels</b></span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/" aria-current="page">Home</Link>
          <a href="#explore">Explore</a>
          <Link href="/plan">Plan Trip</Link>
          <a href="#destinations">Destinations</a>
          <a href="#packages">Packages</a>
          <Link href="/plan?saved=1">My Trips</Link>
        </nav>
        <div className="explore-header-actions">
          <details className="explore-notifications">
            <summary aria-label="Notifications"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg></summary>
            <p>You’re all caught up.</p>
          </details>
          <Link className="explore-profile" aria-label="Open My Trips" href="/plan?saved=1">
            <Image src="/musafiri/05-720.webp" alt="" fill sizes="42px" />
        </Link>
        </div>
      </header>

      <section className="explore-shell explore-hero" aria-labelledby="home-title">
        <p className="explore-kicker">Plan · Explore · Travel</p>
        <h1 id="home-title">Manzil Se Zyada,<br /><em>Safar Ka Maza</em></h1>
        <p className="explore-description">Plan your perfect trip with Musafiri — discover hidden gems, build itineraries, and travel your way.</p>
        <div className="explore-actions">
          <Link className="explore-primary" href="/plan"><span aria-hidden="true">✦</span> Plan a Trip <span aria-hidden="true">→</span></Link>
          <a className="explore-secondary" href="#how-it-works"><span aria-hidden="true">▷</span> How It Works</a>
        </div>
      </section>

      <div className="explore-shell">
        <form className="explore-form" action="/plan" method="get" aria-label="Start planning a trip">
          <div className="explore-field"><span aria-hidden="true">⌖</span><DestinationSearch label="Destination" placeholder="e.g. Manali, Rishikesh, Shoja" required /></div>
          <div className="explore-field"><span aria-hidden="true">▦</span><label>Travel Dates<input aria-label="Travel start date" type="date" name="start" /></label></div>
          <div className="explore-field"><span aria-hidden="true">₹</span><label>Budget<input type="number" name="budget" min="1" max="10000000" placeholder="Any budget (₹)" /></label></div>
          <div className="explore-field"><span aria-hidden="true">△</span><label>Trip Style<select name="style" defaultValue="Adventure">
            <option>Adventure</option><option>Nature</option><option>Photography</option><option>Trekking</option>
            <option>Spiritual</option><option>Weekend</option><option>Family</option><option>Luxury</option>
          </select></label></div>
          <button className="explore-primary"><span aria-hidden="true">⌕</span> Plan My Trip</button>
        </form>
        <ExploreDestinations />
        <section className="explore-guide explore-packages" id="packages" aria-labelledby="packages-title">
          <Image className="explore-guide-photo" src="/musafiri/03-2200.webp" alt="" fill sizes="(max-width: 760px) 100vw, 88vw" />
          <h2 id="packages-title">Packages</h2>
          <p>Pick a starting itinerary and make it your own.</p>
          <div className="explore-guide-grid">
            <Link className="explore-guide-card" href="/plan?days=2&style=Weekend">
              <Image className="explore-package-photo" src="/musafiri/02-720.webp" alt="" fill sizes="(max-width: 520px) 90vw, 42vw" />
              <span className="explore-guide-accent">2 days</span>
              <strong>Weekend escape</strong>
              <span className="explore-package-arrow" aria-hidden="true">↗</span>
            </Link>
            <Link className="explore-guide-card" href="/plan?days=5&style=Adventure">
              <Image className="explore-package-photo" src="/musafiri/05-720.webp" alt="" fill sizes="(max-width: 520px) 90vw, 42vw" />
              <span className="explore-guide-accent">5 days</span>
              <strong>Adventure break</strong>
              <span className="explore-package-arrow" aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
        <section className="explore-guide explore-how" id="how-it-works" aria-labelledby="how-title">
          <Image className="explore-guide-photo" src="/musafiri/04-2200.webp" alt="" fill sizes="(max-width: 760px) 100vw, 88vw" />
          <div className="explore-how-layout">
            <div className="explore-how-intro"><h2 id="how-title">How It Works</h2><Link className="explore-primary" href="/plan">Plan a Trip <span aria-hidden="true">→</span></Link></div>
          <ol className="explore-guide-grid">
            <li className="explore-guide-card"><span className="explore-guide-accent">01</span><strong>Choose a destination</strong><span>Enter where you want to go.</span></li>
            <li className="explore-guide-card"><span className="explore-guide-accent">02</span><strong>Set your trip details</strong><span>Add dates, budget and travellers.</span></li>
            <li className="explore-guide-card"><span className="explore-guide-accent">03</span><strong>Build your itinerary</strong><span>Get a day-by-day plan and ways to get there.</span></li>
          </ol>
          </div>
        </section>
      </div>
    </main>
  );
}
