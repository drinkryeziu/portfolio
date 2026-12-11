import type { Metadata } from "next";
import Link from "next/link";
import WebsiteEstimator from "@/components/WebsiteEstimator";
import { CupRing, DeskLight, PaperFiber, PaperFilters, PencilArrowDownLeft } from "@/components/Paper";
import { PACKAGE_DISCOUNT, PACKAGES, discountLabel, money, salePrice, type PackageId } from "@/lib/websites";

export const metadata: Metadata = {
  title: "Simple websites, fair prices — Drin Kryeziu",
  description:
    "Websites for small businesses, local shops, online stores, portfolios and weddings. Get an instant estimate, hosting and domain included.",
};

const CARDS: { id: PackageId; for: string; items: string[]; tilt: number }[] = [
  {
    id: "personal",
    for: "For portfolios, wedding websites, personal pages and events",
    items: [
      "One page with up to 4 sections",
      "Works on phones, tablets and computers",
      "Your own photos, colors and text",
      "Contact form, or an RSVP form for weddings",
      "Connected to your own domain (yourname.com)",
      "1 round of changes",
    ],
    tilt: -1.2,
  },
  {
    id: "business",
    for: "For small businesses, local shops, salons, restaurants and services",
    items: [
      "Up to 5 pages: Home, About, Services, Gallery, Contact",
      "Google Maps and opening hours",
      "One-tap call and WhatsApp buttons",
      "Contact form that goes to your email",
      "Links to your social media",
      "Basic Google setup so people can find you",
      "2 rounds of changes",
    ],
    tilt: 1.4,
  },
  {
    id: "shop",
    for: "For selling products online",
    items: [
      "Everything in Business, plus:",
      "Up to 20 products added for you, in categories",
      "Cart and card checkout (Stripe or PayPal)",
      "Order emails for you and your customer",
      "Shipping options set up",
      "A short training so you can add products yourself",
      "2 rounds of changes",
    ],
    tilt: -0.8,
  },
];

export default function WebsitesPage() {
  return (
    <div style={{ position: "relative", minHeight: "100vh", overflow: "hidden", background: "#efebe2", color: "#1d1a17", fontFamily: "'Courier Prime', 'Courier New', monospace" }}>
      <PaperFilters />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "multiply" }}>
        <CupRing style={{ top: 40, right: -120 }} smear="right" opacity={0.7} />
        <CupRing style={{ top: 1500, left: -140 }} smear="left" opacity={0.55} />
      </div>

      <div style={{ position: "relative" }}>
        <header style={{ maxWidth: 1120, margin: "0 auto", padding: "28px 24px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 12, borderBottom: "2px solid #1d1a17" }}>
          <Link href="/" style={{ fontFamily: "'Special Elite', monospace", fontSize: 26, color: "#1d1a17", textDecoration: "none" }}>
            Drin Kryeziu<span style={{ color: "#3a30b0" }}>_</span>
          </Link>
          <nav aria-label="Websites" style={{ display: "flex", flexWrap: "wrap", gap: "4px 20px", fontSize: 16 }}>
            <Link href="/" style={{ padding: "12px 0", color: "#1d1a17" }}>
              ← back to the desk
            </Link>
            <a href="#order" style={{ padding: "12px 0", color: "#3a30b0", fontWeight: 700 }}>
              get my estimate ↓
            </a>
          </nav>
        </header>

        <main>
          {/* ---- INTRO ---- */}
          <section style={{ maxWidth: 1120, margin: "0 auto", padding: "64px 24px 24px", boxSizing: "border-box" }}>
            <div className="shadow" style={{ maxWidth: 900, transform: "rotate(-0.7deg)" }}>
              <div className="tape" aria-hidden="true" style={{ top: -20, left: "6%", transform: "rotate(-5deg)" }} />
              <div className="tape" aria-hidden="true" style={{ top: -16, right: "8%", width: 104, transform: "rotate(6deg)" }} />
              <div className="paper web-intro" style={{ backgroundColor: "#fbf9f4", display: "flex", flexDirection: "column", gap: 20 }}>
                <p style={{ margin: 0, fontSize: 14, letterSpacing: 3, textTransform: "uppercase" }}>Websites for small businesses &amp; people</p>
                <h1 style={{ position: "relative", margin: 0, fontFamily: "'Special Elite', monospace", fontWeight: 400, fontSize: "clamp(40px, 7vw, 84px)", lineHeight: 0.95, letterSpacing: -1 }}>
                  A real website, without the big-agency bill.
                  <span className="pencil web-yes" aria-hidden="true">
                    <PencilArrowDownLeft />
                    yes, really
                  </span>
                </h1>
                <p className="web-p">
                  I&apos;m Drin Kryeziu. I&apos;ve spent more than 20 years designing for screens, and today I build apps from the first sketch to the live site. Now I&apos;m putting that
                  to work for the businesses and people around me: the corner shop that needs to show up on Google, the salon that wants online bookings, the photographer who needs a
                  portfolio, the couple who want one beautiful page for their wedding.
                </p>
                <p className="web-p">
                  You get a clean, fast site that works on every phone, designed and built by one person you can actually talk to. Pick a package below, or tell me about your project
                  in the form. You&apos;ll see right away which package fits and roughly what it will cost, hosting and domain included. No surprises, no lock-in: the site and the domain
                  are yours.
                </p>
              </div>
            </div>
          </section>

          {/* ---- PACKAGES ---- */}
          <section style={{ maxWidth: 1120, margin: "0 auto", padding: "64px 24px 24px", boxSizing: "border-box" }}>
            <h2 className="web-h" style={{ fontSize: "clamp(36px, 6vw, 64px)" }}>
              Three ways to start
            </h2>
            <p className="web-small" style={{ margin: "8px 0 0" }}>
              <i>
                {PACKAGE_DISCOUNT > 0 && <b style={{ color: "#3a30b0" }}>Launch offer: {discountLabel()} every package. </b>}
                Prices are starting points. Any extras you need show up in your estimate below.
              </i>
            </p>

            <div className="web-cards">
              {CARDS.map((c) => {
                const pkg = PACKAGES[c.id];
                const featured = c.id === "business";
                return (
                  <div key={c.id} className="shadow web-card-wrap" style={{ transform: `rotate(${c.tilt}deg)` }}>
                    <div className="tape" aria-hidden="true" style={{ top: -18, left: "50%", width: 96, marginLeft: -48, transform: `rotate(${-c.tilt * 2}deg)` }} />
                    {featured && (
                      <span className="pencil web-pick" aria-hidden="true">
                        most people pick this one
                      </span>
                    )}
                    <article className="paper web-card">
                      {PACKAGE_DISCOUNT > 0 && (
                        <span className="web-off" aria-hidden="true">
                          −{Math.round(PACKAGE_DISCOUNT * 100)}%
                        </span>
                      )}
                      <h3 style={{ margin: 0, fontFamily: "'Special Elite', monospace", fontWeight: 400, fontSize: 30 }}>{pkg.name}</h3>
                      <p style={{ position: "relative", alignSelf: "flex-start", margin: "4px 0 0", fontSize: 18 }}>
                        from{" "}
                        {salePrice(c.id) < pkg.price && (
                          <>
                            <s className="web-was" aria-label={`was ${money(pkg.price)}`}>
                              {money(pkg.price)}
                            </s>{" "}
                          </>
                        )}
                        <b style={{ fontFamily: "'Special Elite', monospace", fontWeight: 400, fontSize: 34, color: "#3a30b0" }}>{money(salePrice(c.id))}</b>
                        {featured && (
                          <span className="pencil" aria-hidden="true" style={{ left: -14, top: -12, right: -16, bottom: -12 }}>
                            <svg width="100%" height="100%" viewBox="0 0 200 70" preserveAspectRatio="none" style={{ width: "100%", height: "100%" }}>
                              <path d="M12 38 C 10 14, 70 4, 120 6 C 172 8, 196 22, 192 40 C 188 60, 120 68, 70 64 C 28 60, 6 50, 14 30 C 18 20, 30 14, 44 11" />
                            </svg>
                          </span>
                        )}
                      </p>
                      <p style={{ margin: 0, fontSize: 15, lineHeight: "22px", fontStyle: "italic", color: "#4a4a4a" }}>{c.for}</p>
                      <ul className="web-list">
                        {c.items.map((it) => (
                          <li key={it}>{it}</li>
                        ))}
                      </ul>
                      <a href={`#order-${c.id}`} className={`dm-btn ${featured ? "solid dm-fill" : "line"}`} style={{ marginTop: "auto", fontSize: 16, padding: "0 18px" }}>
                        GET MY ESTIMATE ↓
                      </a>
                    </article>
                  </div>
                );
              })}
            </div>

            <p className="web-small" style={{ maxWidth: 720, margin: "40px 0 0" }}>
              <i>Hosting and your domain are separate running costs, paid to the providers in your name. The estimate below shows them too.</i>
            </p>
          </section>

          {/* ---- FORM + ESTIMATE ---- */}
          <section style={{ maxWidth: 900, margin: "0 auto", padding: "72px 24px 96px", boxSizing: "border-box" }}>
            <WebsiteEstimator />
          </section>
        </main>

        <footer style={{ maxWidth: 1120, margin: "0 auto", padding: 24, boxSizing: "border-box", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, borderTop: "2px solid #1d1a17", fontSize: 14 }}>
          <Link href="/" style={{ color: "#1d1a17" }}>
            ← back to the desk
          </Link>
          <a href="mailto:drinkryeziu@gmail.com" style={{ color: "#3a30b0", fontWeight: 700 }}>
            drinkryeziu@gmail.com
          </a>
        </footer>
      </div>

      <PaperFiber onTop />
      <DeskLight />
    </div>
  );
}
