import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  Cable,
  CalendarDays,
  Check,
  Clock3,
  Cookie,
  Code2,
  Laptop,
  MapPin,
  PlugZap,
  Snowflake,
  Smartphone,
  Sparkles,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import { api } from "./api.js";
import ParachuteNotice from "./ParachuteNotice.jsx";
import "./hacknova.css";
import "./hacknova-christmas.css"; // NEW: Christmas theme, loads after the base styles

const EVENT_START = new Date("2027-01-05T10:00:00+05:30");
const TEAM_PRICING = { 2: 700, 3: 999, 4: 1300, 5: 1500 };
const THEMES = [
  "Generative AI and Agentic AI",
  "Smart Education and Accessibility",
  "Smart Cities and Sustainable Technology",
  "Healthcare Technology and Smart Healthcare",
  "Agriculture and Rural Technology",
  "Smart Campus and Intelligent Automation",
  "Smart Education and EdTech",
  "Green Technology and Sustainable Development",
  "Open Innovation Track",
];
const RULES = [
  {
    title: "Build it during the hackathon",
    text: "Projects must be created during the 24-hour event. Pre-built projects are disqualified. Open-source tools, APIs, datasets, and AI assistants are allowed when declared; copied projects are not.",
  },
  {
    title: "Choose a theme",
    text: "Use any listed theme as your starting point, or bring an original idea for the Open Innovation track.",
  },
  {
    title: "Show your work",
    text: "Use a public or shared GitHub repository with commits visible from the start. Include a clear README with the problem, solution, setup, and tech stack. A working prototype is required; slides alone are not a submission.",
  },
  {
    title: "Align your pitch, prototype and repository",
    text: "Teams may be disqualified if their pitch does not align with the problem statement, their prototype is improperly configured, or their project repository is inaccessible or incomplete.",
  },
  {
    title: "Submit by 9:00 AM on 6 January",
    text: "Submit through the portal before the deadline. Late submissions may lose marks or be disqualified. Prepare an 8–10 slide pitch deck and, if possible, a 2–3 minute demo video as backup.",
  },
  {
    title: "Respect ownership",
    text: "Your team retains ownership of its intellectual property. Organisers may use event screenshots and project demos for publicity.",
  },
];

function EventCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(0, EVENT_START.getTime() - now);
  const values = [
    ["days", Math.floor(remaining / 86400000)],
    ["hours", Math.floor(remaining / 3600000) % 24],
    ["minutes", Math.floor(remaining / 60000) % 60],
    ["seconds", Math.floor(remaining / 1000) % 60],
  ];

  return (
    <div className="hacknova-countdown" aria-label="Countdown to Hacknova 2K27">
      {values.map(([label, value]) => (
        <div key={label}>
          <strong>{String(value).padStart(2, "0")}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function RegistrationAction({ className = "", registrationOpen = true }) {
  if (!registrationOpen) {
    return (
      <span className={`hacknova-register-closed ${className}`}>
        Registrations are currently closed
      </span>
    );
  }
  return (
    <Link className={`button button-lime ${className}`} to="/register">
      Register your team <ArrowUpRight size={17} />
    </Link>
  );
}

export default function HacknovaHome({ showCredit = false, showNotice = false }) {
  const [event, setEvent] = useState(null);
  const [eventError, setEventError] = useState("");
  useEffect(() => {
    document.title = "Hacknova 2K27 — ANITS Hackathon";
  }, []);
  useEffect(() => {
    let active = true;
    api("/event")
      .then((result) => {
        if (active) {
          setEvent(result.event);
          setEventError("");
        }
      })
      .catch((error) => {
        if (active)
          setEventError(
            `Live event details could not be loaded: ${error.message}`,
          );
      });
    return () => {
      active = false;
    };
  }, []);

  const pricing = event?.teamPricing || TEAM_PRICING;

  return (
    <>
      <main className="hacknova-page">
        <section className="hacknova-hero" id="home">
          <div className="hacknova-hero-grid" aria-hidden="true" />
          <div className="hacknova-hero-inner">
            <div className="hacknova-hero-copy">
              <p className="hacknova-department">ANITS - Department of CSE presents</p>
              <div className="hacknova-event-presenter">
                <strong>Cursors 2K27</strong>
                <span>National Level Hackathon</span>
              </div>
              <h1>
                HACKNOVA
                <br />
                <span>2K27</span>
              </h1>
              <p className="hacknova-intro">
                Start 2027 with innovation. Bring your team, turn a real-world
                problem into a working solution, and build something that
                matters in 24 hours.
              </p>
              <div className="hacknova-pass-callout">
                <Ticket size={19} />
                <p><strong>Entry pass required</strong><span>Your pass is issued after your registration payment is verified. Download it from your dashboard and bring it for event entry.</span></p>
              </div>
              <div className="hacknova-actions">
                <RegistrationAction
                  registrationOpen={event?.registrationOpen === true}
                />
                <a className="hacknova-explore" href="#event-details">
                  Explore the event <ArrowDown size={16} />
                </a>
              </div>
              <div className="hacknova-hero-facts">
                <span>
                  <Clock3 size={16} /> 24 hours
                </span>
                <span>
                  <Users size={16} /> Teams of 2–5
                </span>
                <span>
                  <Trophy size={16} /> ₹50,000 prize pool
                </span>
              </div>
            </div>
            <div
              className="hacknova-hero-art"
              aria-label="Hacknova innovation challenge"
            >
              <div className="hacknova-art-orbit hacknova-orbit-one" />
              <div className="hacknova-art-orbit hacknova-orbit-two" />
              <div className="hacknova-art-core">
                <Code2 size={54} />
                <span>IDEA → IMPACT</span>
              </div>
              <div className="hacknova-art-label hacknova-label-top">
                BUILD
                <br />
                WHAT'S NEXT
              </div>
              <div className="hacknova-art-label hacknova-label-bottom">
                05—06
                <br />
                <small>JAN · ANITS</small>
              </div>
              <Sparkles className="hacknova-art-spark" size={26} />
            </div>
            <div className="hacknova-hero-bottom">
              <span>
                <CalendarDays size={16} /> 5–6 January 2027 <i>·</i> CSE
                Department, ANITS
              </span>
              <div>
                <small>THE BUILD BEGINS IN</small>
                <EventCountdown />
              </div>
            </div>
          </div>
        </section>

        <section className="hacknova-overview" id="event-details">
          <div className="hacknova-section-heading">
            <span className="hacknova-index">01 / EVENT AT A GLANCE</span>
            <h2>
              One team. One idea.
              <br />
              <span>One big innovation.</span>
            </h2>
            <p>
              Hacknova is a national-level, 24-hour hackathon where ideas meet
              implementation. Analyse a real problem, collaborate, prototype,
              and present a solution that works.
            </p>
          </div>
          <div className="hacknova-highlights">
            <article>
              <span>
                <Trophy />
              </span>
              <small>WIN BIG</small>
              <h3>₹50,000 prize pool</h3>
              <p>Compete with innovators and earn recognition for your work.</p>
            </article>
            <article>
              <span>
                <Sparkles />
              </span>
              <small>MAKE AN IMPACT</small>
              <h3>Solve real problems</h3>
              <p>Turn an idea into a working prototype with your team.</p>
            </article>
            <article>
              <span>
                <Users />
              </span>
              <small>BUILD TOGETHER</small>
              <h3>Meet brilliant minds</h3>
              <p>
                Collaborate, learn, and showcase your creativity and technical
                skills.
              </p>
            </article>
            <article>
              <span>
                <BadgeCheck />
              </span>
              <small>GET RECOGNIZED</small>
              <h3>Show what you can do</h3>
              <p>
                Present your project, demonstrate your build, and earn
                certificates.
              </p>
            </article>
          </div>
        </section>

        <section className="hacknova-themes" id="themes">
          <div className="hacknova-section-heading">
            <span className="hacknova-index">02 / CHOOSE YOUR DIRECTION</span>
            <h2>Hackathon<br /><span>themes.</span></h2>
            <p>Choose a theme as your starting point, or bring a fresh idea to the Open Innovation track.</p>
          </div>
          <div className="hacknova-theme-grid">
            {THEMES.map((title, index) => (
              <article className="hacknova-theme-card" key={title}>
                <span className="hacknova-theme-number">0{index + 1}</span>
                <Snowflake size={21} aria-hidden="true" />
                <h3>{title}</h3>
              </article>
            ))}
          </div>
        </section>

        <section className="hacknova-schedule" id="schedule">
          <div className="hacknova-schedule-heading">
            <div>
              <span className="hacknova-index">03 / EVENT TIMELINE</span>
              <h2>
                Check in.
                <br />
                <span>Build. Pitch. Demo.</span>
              </h2>
            </div>
            <div className="hacknova-venue">
              <MapPin size={18} />
              <span>
                CSE Department
                <br />
                <b>ANITS, Visakhapatnam</b>
              </span>
            </div>
          </div>
          <div className="hacknova-timeline">
            <article>
              <CalendarDays className="hacknova-timeline-icon" aria-hidden="true" />
              <span className="hacknova-round">CHECK-IN</span>
              <time>5 JAN · 8:30 AM</time>
              <h3>Team reporting</h3>
              <p>
                Bring your college ID and registration pass. Get checked in and
                set up for the event.
              </p>
            </article>
            <article>
              <Clock3 className="hacknova-timeline-icon" aria-hidden="true" />
              <span className="hacknova-round">THE 24-HOUR BUILD</span>
              <time>5 JAN · 10:00 AM → 6 JAN · 10:00 AM</time>
              <h3>Hackathon begins</h3>
              <p>Build for 24 hours on campus. Wi-Fi will be provided.</p>
            </article>
            <article>
              <Sparkles className="hacknova-timeline-icon" aria-hidden="true" />
              <span className="hacknova-round">ROUND 1</span>
              <time>5 JAN · 5:00 PM ONWARDS</time>
              <h3>Idea, prototype & pitch</h3>
              <p>
                Analyse the problem, explain your idea, implement it, show a
                working prototype, and present your PPT.
              </p>
            </article>
            <article>
              <Check className="hacknova-timeline-icon" aria-hidden="true" />
              <span className="hacknova-round">FINAL SUBMISSION</span>
              <time>6 JAN · BY 9:00 AM</time>
              <h3>Submit your project</h3>
              <p>Shortlisted teams submit their complete implementation, source code and project files through the portal.</p>
            </article>
            <article>
              <BadgeCheck className="hacknova-timeline-icon" aria-hidden="true" />
              <span className="hacknova-round">ROUND 2</span>
              <time>6 JAN · 10:00 AM ONWARDS</time>
              <h3>Final demonstration</h3>
              <p>
                Present and demonstrate your final solution to the judges.
              </p>
            </article>
          </div>
        </section>

        <section className="hacknova-rules" id="rules">
          <div className="hacknova-rules-heading">
            <span className="hacknova-index">04 / READ BEFORE YOU BUILD</span>
            <h2>
              Rules of the
              <br />
              <span>challenge.</span>
            </h2>
            <p>
              Every team member must be registered and present. Bring a valid
              college ID and your registration pass for check-in.
            </p>
            <div className="hacknova-team-pricing">
              <h3>Team registration</h3>
              {Object.entries(pricing).map(([size, price]) => (
                <div key={size}>
                  <span>{size} members</span>
                  <strong>
                    ₹{Number(price).toLocaleString("en-IN")} / team
                  </strong>
                </div>
              ))}
              <small>
                Cross-college teams are welcome. No member changes after the
                registration deadline.
              </small>
            </div>
          </div>
          <div className="hacknova-rule-list">
            {RULES.map((rule, index) => (
              <article key={rule.title}>
                <span>0{index + 1}</span>
                <div>
                  <h3>{rule.title}</h3>
                  <p>{rule.text}</p>
                </div>
              </article>
            ))}
            <article>
              <span>07</span>
              <div>
                <h3>Stay for the full event</h3>
                <p>
                  Teams must remain on campus for the full 24 hours until the
                  organisers declare the hackathon complete. Judges’ decisions
                  are final.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section className="hacknova-logistics">
          <div className="hacknova-logistics-intro">
            <span className="hacknova-index">05 / PARTICIPANT GUIDE</span>
            <h2>
              What to bring.
              <br />
              <span>What to expect.</span>
            </h2>
          </div>
          <div className="hacknova-logistics-grid">
            <article>
              <Laptop />
              <h3>Laptop</h3>
              <p>Bring a laptop for building and presenting your project.</p>
            </article>
            <article>
              <PlugZap />
              <h3>Charger</h3>
              <p>Bring your laptop charger and any essential power accessories.</p>
            </article>
            <article>
              <Cable />
              <h3>Network OTG</h3>
              <p>Bring a network OTG adapter and Ethernet cables if your setup requires them.</p>
            </article>
            <article>
              <Smartphone />
              <h3>Airtel one-day pack</h3>
              <p>Keep an active Airtel one-day data pack available as a backup connection.</p>
            </article>
            <article>
              <BedDouble />
              <h3>Accommodation</h3>
              <p>Accommodation will be provided for participants.</p>
            </article>
            <article>
              <Cookie />
              <h3>Food arrangements</h3>
              <p>Only snacks will be provided. Please arrange your meals accordingly.</p>
            </article>
          </div>
          <p className="hacknova-conduct-note">
            <Check size={16} /> Keep your college ID and mandatory entry pass
            ready for check-in. Be respectful to participants, volunteers and
            judges; harassment, discrimination, or tampering with venue systems
            is not allowed.
          </p>
        </section>
        {eventError && (
          <p className="hacknova-event-error" role="status">
            {eventError}
          </p>
        )}

        <section className="hacknova-prizes" id="prizes">
          <div className="hacknova-prize-icon">
            <Trophy size={32} />
          </div>
          <div>
            <span className="hacknova-index">06 / YOUR NEXT CHAPTER</span>
            <h2>
              Build it.
              <br />
              <span>Show the world.</span>
            </h2>
          </div>
          <strong>
            ₹50,000<small>TOTAL PRIZE POOL</small>
          </strong>
        </section>

        <section className="hacknova-contact" id="contact">
          <div>
            <span className="hacknova-index">07 / NEED HELP?</span>
            <h2>
              Talk to the
              <br />
              <span>organisers.</span>
            </h2>
            <p>
              Questions about registration or the event? Reach out to the team.
            </p>
          </div>
          <div className="hacknova-contact-list">
            <a href="tel:+918688415971">
              <span>MD. Sheihjadi</span>
              <strong>
                86884 15971 <ArrowRight size={16} />
              </strong>
            </a>
            <a href="tel:+917008456227">
              <span>S. Lakshmi</span>
              <strong>
                70084 56227 <ArrowRight size={16} />
              </strong>
            </a>
            <a href="tel:+917780426985">
              <span>Ch. Sai Vivek</span>
              <strong>
                77804 26985 <ArrowRight size={16} />
              </strong>
            </a>
          </div>
        </section>

        {showCredit && (
          <div className="site-credit-band">
            <span>Website Designed by</span>
            <a href="https://www.linkedin.com/in/phanikumarkodukulla" target="_blank" rel="noopener noreferrer">
              K.V.K. Phani Kumar
            </a>
          </div>
        )}

        <footer className="hacknova-footer">
          <Link className="hacknova-footer-brand" to="/">
            <Code2 size={18} /> HACKNOVA <b>2K27</b>
          </Link>
          <span>5–6 JANUARY 2027 · CSE DEPARTMENT, ANITS · VISAKHAPATNAM</span>
          <Link className="hacknova-jury-link" to="/jury/login">JURY ACCESS</Link>
        </footer>
      </main>
      {showNotice && <ParachuteNotice message="Registration closes on December 31." rise={3.5} hold={6} exit={3} />}
    </>
  );
}
