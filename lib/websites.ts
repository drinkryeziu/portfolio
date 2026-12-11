/* Websites page (/websites): all prices and the estimate rules live here.
   The page shows them, the estimator calculates in the browser, and /api/website-request
   recalculates on the server before saving, so nobody can send a fake price. */

export type PackageId = "personal" | "business" | "shop";

// Package prices (confirmed Dec 2026). Keep the Packages tab of the price-builder sheet in sync.
export const PACKAGES: Record<PackageId, { name: string; price: number; includedPages: number }> = {
  personal: { name: "Personal", price: 400, includedPages: 1 },
  business: { name: "Business", price: 900, includedPages: 5 },
  shop: { name: "Online shop", price: 1800, includedPages: 5 },
};

/** Launch markdown on the package prices (not on extras). Set to 0 to end the offer. */
export const PACKAGE_DISCOUNT = 0.3;
/** What the client actually pays for a package, after the markdown. */
export const salePrice = (id: PackageId) => Math.round(PACKAGES[id].price * (1 - PACKAGE_DISCOUNT));
export const discountLabel = () => `${Math.round(PACKAGE_DISCOUNT * 100)}% off`;

/** Products added for you in the Online shop package. More than this is confirmed after a chat. */
export const SHOP_INCLUDED_PRODUCTS = 20;

export type ExtraId = "logo" | "copywriting" | "booking" | "language" | "blog" | "ai" | "photos" | "email" | "rush" | "care";

export const EXTRA_PAGE_PRICE = 100;

export const EXTRAS: Record<ExtraId, { label: string; price: number; monthly?: boolean }> = {
  logo: { label: "Logo design", price: 200 },
  copywriting: { label: "I write the text for you", price: 200 },
  booking: { label: "Online booking or appointments", price: 200 },
  language: { label: "Second language", price: 200 },
  blog: { label: "Blog or news section", price: 150 },
  ai: { label: "AI features (e.g. a chat assistant that answers your customers)", price: 500 },
  photos: { label: "Photo editing", price: 50 },
  email: { label: "Professional email (you@yourbusiness.com) setup", price: 50 },
  rush: { label: "Rush delivery", price: 200 },
  care: { label: "Monthly care: updates, backups, small edits", price: 100, monthly: true },
};

export const EXTRA_IDS = Object.keys(EXTRAS) as ExtraId[];

// Running costs, paid by the client to the providers. Checked Dec 2026; review every few months.
export const HOSTING = {
  domainPerYear: 20, // .com is about $10–20/yr depending on registrar (prices rose Nov 2026)
  vercelHobby: 0, // free, but personal & non-commercial use only
  vercelPro: 20, // per month, needed for any business or shop site
  supabaseFree: 0, // free projects pause after 1 week without activity
  supabasePro: 25, // per month, for business/shop sites that store data
};

/* ---- Form answers ------------------------------------------------------- */

export type SiteType = "personal" | "wedding" | "business" | "shop" | "unsure";
export type Timing = "none" | "month" | "asap";
export type HasDomain = "yes" | "no" | "unsure";

export const SITE_TYPES: { id: SiteType; label: string }[] = [
  { id: "personal", label: "Personal page or portfolio" },
  { id: "wedding", label: "Wedding or event" },
  { id: "business", label: "Business or local shop" },
  { id: "shop", label: "Online shop" },
  { id: "unsure", label: "Not sure yet" },
];
export const TIMINGS: { id: Timing; label: string }[] = [
  { id: "none", label: "No rush" },
  { id: "month", label: "In the next month" },
  { id: "asap", label: "As soon as possible" },
];
export const DOMAIN_ANSWERS: { id: HasDomain; label: string }[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
  { id: "unsure", label: "Not sure" },
];

export type EstimateInput = {
  type: SiteType;
  description: string;
  pages?: number;
  products?: number;
  extras: ExtraId[];
  timing: Timing;
  hasDomain: HasDomain;
};

export type Line = { label: string; amount: number; period: "once" | "month" | "year"; note?: string; was?: number };

export type Estimate = {
  packageId: PackageId;
  reason: string; // the "Why:" sentence
  suggestedExtras: ExtraId[]; // from the description, for pre-ticking
  lines: Line[];
  buildTotal: number;
  monthly: number;
  domainPerYear: number;
  firstYear: number;
  notes: string[];
};

/* ---- Reading the description -------------------------------------------- */

const SELLING = /\b(sell|selling|sells|checkout|cart|payments?|orders?|products?|e-?commerce|online (shop|store)|web ?shop)\b/i;
const BUSINESS = /\b(business|salon|barber|restaurant|cafe|café|bakery|clinic|dentist|services?|customers?|clients?|company|shop|store|studio|gym|agency|office)\b/i;
const RSVP = /\b(rsvp|guests?|guest list|wedding)\b/i;

const SUGGEST: { id: ExtraId; re: RegExp; why: string }[] = [
  { id: "booking", re: /\b(book|booking|bookings|appointments?|reserve|reservations?|schedul\w*)\b/i, why: "want online bookings" },
  { id: "logo", re: /\b(logo|branding|brand)\b/i, why: "need a logo" },
  { id: "blog", re: /\b(blog|news|articles?)\b/i, why: "want a blog" },
  { id: "ai", re: /\b(ai|a\.i\.|chat ?bot|chat assistant|artificial intelligence|gpt|chatgpt)\b/i, why: "want AI features" },
  { id: "language", re: /\b(two languages|bilingual|second language|english and|and english|multilingual)\b/i, why: "need a second language" },
  { id: "copywriting", re: /(don'?t have (the |any )?(text|words|content)|write the text|help with (the )?(words|text)|no text)/i, why: "want help with the text" },
  { id: "rush", re: /\b(asap|urgent|next week|quickly|as soon as possible)\b/i, why: "need it soon" },
  { id: "email", re: /(professional email|business email|email@|@mybusiness|email address with)/i, why: "want a professional email" },
];

function numberBefore(text: string, word: RegExp): number | undefined {
  const m = text.match(new RegExp(`(\\d{1,4})\\s*${word.source}`, "i"));
  return m ? Number(m[1]) : undefined;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/* ---- The estimate ------------------------------------------------------- */

export function estimate(input: EstimateInput): Estimate {
  const text = input.description || "";
  const extras = new Set(input.extras);
  const pagesGiven = input.pages ?? numberBefore(text, /pages?\b/);
  const products = input.products ?? numberBefore(text, /products?\b/) ?? 0;

  // 5.2 suggested extras from the description (and Rush for "As soon as possible")
  const suggested = SUGGEST.filter((s) => s.re.test(text)).map((s) => s.id);
  if (input.timing === "asap" && !suggested.includes("rush")) suggested.push("rush");

  // 5.1 pick the package: first match wins
  let packageId: PackageId;
  let why: string;
  if (input.type === "shop" || products > 0 || SELLING.test(text)) {
    packageId = "shop";
    why =
      input.type === "shop"
        ? "you want to sell online"
        : products > 0
          ? `you plan to sell ${plural(products, "product", "products")} online`
          : "you mentioned selling online";
  } else if (input.type === "business" || (pagesGiven ?? 0) >= 3 || extras.has("booking") || BUSINESS.test(text)) {
    packageId = "business";
    why =
      input.type === "business" || BUSINESS.test(text)
        ? "you described a local business"
        : extras.has("booking")
          ? "you want online bookings"
          : `you need ${pagesGiven} pages`;
  } else {
    packageId = "personal";
    why = input.type === "wedding" || /\bwedding|event|party\b/i.test(text) ? "you're planning a wedding or event" : "you want a personal page or portfolio";
  }

  const pkg = PACKAGES[packageId];
  const pages = Math.max(1, pagesGiven ?? pkg.includedPages);
  const lines: Line[] = [];
  const notes: string[] = [];

  // 5.3 build price (one time)
  const sale = salePrice(packageId);
  lines.push(sale < pkg.price ? { label: `${pkg.name} package`, amount: sale, period: "once", was: pkg.price, note: discountLabel() } : { label: `${pkg.name} package`, amount: pkg.price, period: "once" });
  const extraPages = Math.max(0, pages - pkg.includedPages);
  if (extraPages > 0) lines.push({ label: `Extra pages (${extraPages})`, amount: extraPages * EXTRA_PAGE_PRICE, period: "once" });
  for (const id of EXTRA_IDS) {
    if (!extras.has(id) || EXTRAS[id].monthly) continue;
    lines.push({ label: EXTRAS[id].label.replace(/ \(.*\)$/, ""), amount: EXTRAS[id].price, period: "once" });
  }
  const buildTotal = lines.reduce((s, l) => s + l.amount, 0);
  if (packageId === "shop" && products > SHOP_INCLUDED_PRODUCTS) {
    notes.push(`The package adds ${SHOP_INCLUDED_PRODUCTS} products for you. For ${products}, I'll confirm the price after a chat, or you add the rest yourself after the training.`);
  }

  // 5.4 running costs
  const domainPerYear = input.hasDomain === "yes" ? 0 : HOSTING.domainPerYear;
  lines.push(
    input.hasDomain === "yes"
      ? { label: "Domain", amount: 0, period: "year", note: "you already have it" }
      : { label: "Domain (yourname.com)", amount: HOSTING.domainPerYear, period: "year", note: "about" },
  );
  const vercel = packageId === "personal" ? HOSTING.vercelHobby : HOSTING.vercelPro;
  lines.push({ label: packageId === "personal" ? "Hosting — Vercel Hobby" : "Hosting — Vercel Pro", amount: vercel, period: "month" });

  let supabase = 0;
  if (packageId === "shop" || (packageId === "business" && (extras.has("booking") || extras.has("blog")))) {
    supabase = HOSTING.supabasePro;
    lines.push({ label: "Database — Supabase Pro", amount: supabase, period: "month" });
  } else if (packageId === "personal" && (input.type === "wedding" || RSVP.test(text))) {
    lines.push({ label: "Database — Supabase Free", amount: HOSTING.supabaseFree, period: "month", note: "for RSVPs" });
  }
  const care = extras.has("care") ? EXTRAS.care.price : 0;
  if (care) lines.push({ label: "Monthly care (optional)", amount: care, period: "month" });

  const monthly = vercel + supabase + care;
  const firstYear = buildTotal + domainPerYear + 12 * monthly;

  // the "Why:" sentence: package reason, then extras the description asked for
  const wants = SUGGEST.filter((s) => suggested.includes(s.id) && !why.includes(s.why)).map((s) => s.why);
  if (input.timing === "asap" && !wants.includes("need it soon")) wants.push("need it soon");
  const reason = `${capital(why)}${wants.length ? ` and ${joinAnd(wants)}` : ""}.`;

  return { packageId, reason, suggestedExtras: suggested, lines, buildTotal, monthly, domainPerYear, firstYear, notes };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const joinAnd = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export const money = (n: number) => `$${n.toLocaleString("en-US")}`;

/* ---- Server-side checking of what the browser sent ---------------------- */

const pick = <T extends string>(v: unknown, list: { id: T }[], fallback: T): T =>
  list.some((x) => x.id === v) ? (v as T) : fallback;

function intIn(v: unknown, min: number, max: number): number | undefined {
  if (v === "" || v === null || v === undefined) return undefined;
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
}

/** Turns untrusted JSON into a clean EstimateInput. Description is cut to 3,000 characters. */
export function cleanInput(body: Record<string, unknown>): EstimateInput {
  const rawExtras = Array.isArray(body.extras) ? body.extras : [];
  return {
    type: pick(body.type, SITE_TYPES, "unsure"),
    description: String(body.description ?? "").trim().slice(0, 3000),
    pages: intIn(body.pages, 1, 20),
    products: intIn(body.products, 0, 10000),
    extras: EXTRA_IDS.filter((id) => rawExtras.includes(id)),
    timing: pick(body.timing, TIMINGS, "none"),
    hasDomain: pick(body.hasDomain, DOMAIN_ANSWERS, "unsure"),
  };
}

/* ---- Plain-text receipt (email body and mailto fallback) ---------------- */

const W = 48;
const dots = (left: string, right: string) => `${left} ${".".repeat(Math.max(2, W - left.length - right.length - 2))} ${right}`;
const per = (l: Line) => (l.period === "month" ? " / month" : l.period === "year" ? " / year" : "");

export function receiptText(est: Estimate): string {
  const once = est.lines.filter((l) => l.period === "once");
  const running = est.lines.filter((l) => l.period !== "once");
  const rule = "-".repeat(W);
  return [
    "ESTIMATE · drinkryeziu.com/websites",
    "",
    dots("Best fit for you", PACKAGES[est.packageId].name.toUpperCase()),
    `  Why: ${est.reason}`,
    "",
    "BUILD (one time)",
    ...once.map((l) => dots(`  ${l.label}${l.was ? ` (${l.note}, was ${money(l.was)})` : ""}`, money(l.amount))),
    rule,
    dots("  One-time total", money(est.buildTotal)),
    "",
    "RUNNING COSTS (paid to the providers, in your name)",
    ...running.map((l) => dots(`  ${l.label}`, l.note === "you already have it" ? "you have it, $0" : `${l.note === "about" ? "~" : ""}${money(l.amount)}${per(l)}`)),
    rule,
    dots("  Monthly", `${money(est.monthly)} / month`),
    "",
    dots("FIRST YEAR, ALL IN", `~${money(est.firstYear)}`),
    ...(est.notes.length ? ["", ...est.notes] : []),
  ].join("\n");
}
