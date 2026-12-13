import Image from "next/image";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { SwipeRow } from "@/components/kusa/SwipeRow";
import { InView } from "@/components/kusa/InView";
import { MotifCluster } from "@/components/kusa/Motif";
import { getLang, getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";
import { faqFor, sectorsFor, solutionsFor } from "@/lib/content-i18n";
import { MENU_ORDER } from "@/lib/solution-meta";

/* ───────────── Shared bits of the original KUSA language ───────────── */

export function GoldDot() {
  return <span className="flex-none rounded-full bg-gold" style={{ width: 4, height: 4 }} aria-hidden="true" />;
}

export function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
      <path d="M3 8h10M13 8 9 4M13 8l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Check() {
  return (
    <span className="flex-none flex items-center justify-center rounded-full" style={{ width: 16, height: 16, background: "#E5F3E9" }}>
      <svg width="9" height="7" viewBox="0 0 9 7" fill="none" aria-hidden="true">
        <path d="M1 3.5L3.33333 5.5L8 1" stroke="#62A97B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const PARTNERS = [
  { name: "Orange Money", src: "/images/partner-orange.png", width: 46, height: 46 },
  { name: "MTN MoMo", src: "/images/partner-mtn.png", width: 78, height: 46 },
  { name: "PayPal", src: "/images/partner-paypal.png", width: 52, height: 46 },
  { name: "Mastercard", src: "/images/partner-mastercard.png", width: 68, height: 46 },
  { name: "Visa", src: "/images/partner-visa.png", width: 88, height: 38 },
];

/* ───────────── Partner ribbon (original) ───────────── */
export async function PartnerRibbon() {
  const tr = await getTr();
  return (
    <section aria-label={tr("Moyens de paiement acceptés", "Accepted payment methods")} className="w-full bg-surface border-y border-line-2 shadow-xs">
      <div className="w-full max-w-[1440px] mx-auto min-h-[75px] flex flex-col lg:flex-row items-center justify-between px-4 sm:px-8 lg:px-16 py-4 lg:py-0 gap-4 lg:gap-8">
        <ScrollReveal direction="right" delay={50} distance={18}>
          <p className="font-jura font-bold text-[14px] sm:text-[15px] lg:text-[16px] text-center lg:text-left tracking-tight sm:whitespace-nowrap leading-[140%] text-slate">
            {tr(
              "Intégration rapide, plusieurs moyens de paiement, en XAF, sur un seul compte.",
              "Fast integration, multiple payment methods, in XAF, on one account."
            )}
          </p>
        </ScrollReveal>
        <ul className="w-full lg:w-auto flex items-center justify-between sm:justify-center lg:justify-end gap-2 sm:gap-8 lg:gap-11 flex-1 py-1 [--logo-k:0.7] sm:[--logo-k:1]">
          {PARTNERS.map((p, i) => (
            <li key={p.name}>
              <ScrollReveal direction="up" delay={80 + i * 60} distance={15}>
                <div className="logo-chip flex items-center justify-center opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-300" style={{ width: `calc(${p.width}px * var(--logo-k))`, height: `calc(${p.height}px * var(--logo-k))` }}>
                  <Image src={p.src} alt={p.name} width={p.width * 2} height={p.height * 2} className="w-full h-full object-contain select-none" />
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────── Products: the three solutions (Jèko: Checkout · Terminal · Liens) ───────────── */
const productCards = (tr: Tr): Record<string, { tag: string; cta: string; features: string[] }> => ({
  "paiement-en-boutique": {
    tag: tr("EN BOUTIQUE", "IN STORE"),
    cta: tr("Mettre en place", "Set it up"),
    features: [
      tr("QR code ou demande sur le téléphone", "QR code or request sent to the phone"),
      tr("Aucun matériel à acheter", "No hardware to buy"),
      tr("Statut en direct à la caisse", "Live status at the till"),
    ],
  },
  "paiement-en-ligne": {
    tag: "API",
    cta: tr("Intégrer l'API", "Integrate the API"),
    features: [
      "REST & JSON",
      tr("Webhooks de statut signés", "Signed status webhooks"),
      tr("Environnement de test gratuit", "Free test environment"),
    ],
  },
  "liens-de-paiement": {
    tag: "NO-CODE",
    cta: tr("Créer un lien", "Create a link"),
    features: [
      tr("Montant fixe ou libre", "Fixed or open amount"),
      tr("Partage WhatsApp, SMS, email", "Share by WhatsApp, SMS, email"),
      tr("Suivi en temps réel", "Real-time tracking"),
    ],
  },
});

/* Media panel on top of each product card (Jèko-style): a tinted stage, the visual cropped by its bottom edge.
   The visuals are pictures of the product, so they keep fixed light colours in both themes. */
const PANEL = "relative block w-full h-[240px] overflow-hidden rounded-[14px] ring-1 ring-inset ring-black/[0.04]";

function ProductMedia({ slug, tr }: { slug: string; tr: Tr }) {
  if (slug === "paiement-en-boutique") {
    return (
      <span className={PANEL} style={{ background: "#E7F2ED" }}>
        <Image
          src="/images/product-boutique-qr-phone.webp"
          alt={tr(
            "Téléphone affichant un QR code KUSA de 10 000 XAF, en attente de validation",
            "Phone showing a KUSA QR code for 10,000 XAF, awaiting approval"
          )}
          width={986}
          height={1511}
          quality={95}
          sizes="240px"
          className="absolute left-1/2 top-[14px] w-[232px] max-w-none h-auto -ml-[116px] select-none drop-shadow-[0_18px_24px_rgba(11,62,51,0.22)]"
        />
      </span>
    );
  }

  if (slug === "paiement-en-ligne") {
    return (
      <span className={PANEL} style={{ background: "#E1DDFC" }}>
        <Image
          src="/images/product-online-checkout.webp"
          alt={tr(
            "Page de paiement KUSA : Orange Money, MTN MoMo, Visa et Mastercard, 25 000 XAF à payer",
            "KUSA checkout page: Orange Money, MTN MoMo, Visa and Mastercard, 25,000 XAF to pay"
          )}
          width={1536}
          height={1024}
          quality={92}
          sizes="(min-width: 768px) 380px, 86vw"
          className="absolute inset-0 w-full h-full object-cover object-[center_45%] select-none"
        />
      </span>
    );
  }

  // liens-de-paiement: a phone cropped by the panel, the link chip laid across it
  return (
    <span className={PANEL} style={{ background: "#F4EDDA" }} role="img" aria-label={tr("Lien de paiement de 25 000 F CFA sur téléphone", "25,000 F CFA payment link on a phone")}>
      <span className="absolute left-1/2 top-5 w-[224px] h-[300px] -ml-[112px] rounded-[36px] p-[7px]" style={{ background: "#0D1B2A" }} aria-hidden="true">
        <span className="relative flex flex-col h-full rounded-[30px] bg-white overflow-hidden px-5 pt-3">
          <span className="absolute left-1/2 top-2 w-[64px] h-[18px] -ml-[32px] rounded-full" style={{ background: "#0D1B2A" }} />
          <span className="flex items-center justify-between font-inter font-semibold text-[11px] text-[#0D1B2A]">
            9:41
            <span className="flex items-center gap-1">
              <svg width="15" height="9" viewBox="0 0 15 9" fill="#0D1B2A"><rect x="0" y="6" width="2.5" height="3" rx="0.6" /><rect x="4" y="4" width="2.5" height="5" rx="0.6" /><rect x="8" y="2" width="2.5" height="7" rx="0.6" /><rect x="12" y="0" width="2.5" height="9" rx="0.6" /></svg>
              <span className="w-[20px] h-[10px] rounded-[3px] border border-[#0D1B2A]/60 p-[1.5px]"><span className="block h-full w-full rounded-[1.5px] bg-[#0D1B2A]" /></span>
            </span>
          </span>
          <svg className="mt-4" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#0D1B2A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8H3M7 4 3 8l4 4" /></svg>
          <span className="mt-4 font-inter text-[10.5px] text-[#3B4A50]">{tr("Montant à encaisser", "Amount to collect")}</span>
          <span className="font-roboto font-bold text-[19px] leading-[125%] text-[#0B3E33]">
            25 000 <span className="text-[10px] font-semibold">F CFA</span>
          </span>
          <span className="mt-[86px] flex items-center gap-2.5 opacity-40 blur-[1.5px]">
            <Image src="/images/partner-mtn.png" alt="" width={56} height={56} className="w-7 h-7 rounded-full object-contain bg-[#FFCB05]" />
            <span className="flex flex-col gap-1">
              <span className="font-inter font-semibold text-[11px] text-[#0D1B2A]">MTN MoMo</span>
              <span className="h-[7px] w-[64px] rounded-full bg-[#DBAE40]" />
            </span>
          </span>
        </span>
      </span>

      <span className="absolute left-4 right-4 top-[104px] flex items-center gap-3.5 rounded-full bg-white/95 p-2 pr-4 shadow-[0_1px_2px_rgba(11,62,51,0.06),0_16px_32px_-10px_rgba(11,62,51,0.28)]" aria-hidden="true">
        <span className="flex-none w-[60px] h-[60px] rounded-full flex items-center justify-center" style={{ background: "#E7F2ED" }}>
          <span className="w-[42px] h-[42px] rounded-full flex items-center justify-center" style={{ background: "#0B3E33" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DBAE40" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </span>
        </span>
        <span className="flex-1 font-roboto font-bold text-[21px] leading-[112%] tracking-[-0.01em] text-[#0B3E33]">
          {tr("Lien de", "Payment")}
          <br />
          {tr("paiement", "link")}
        </span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#3B4A50" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 4 4 4-4 4" /></svg>
      </span>
    </span>
  );
}

export async function Products() {
  const lang = await getLang();
  const tr = await getTr();
  const solutions = solutionsFor(lang);
  const cards = productCards(tr);
  const items = MENU_ORDER.map((slug) => solutions.find((s) => s.slug === slug)).filter(
    (s): s is (typeof solutions)[number] => Boolean(s)
  );
  return (
    <section id="produits" aria-labelledby="produits-h" className="w-full bg-cream flex justify-center py-16 sm:py-20 lg:py-[96px] px-4 sm:px-8 xl:px-0">
      <div className="w-full max-w-[1200px] flex flex-col items-start gap-8 sm:gap-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between w-full gap-4 lg:gap-12">
          <div className="flex flex-col items-start gap-3 sm:gap-4 max-w-[560px]">
            <ScrollReveal direction="up" delay={100} distance={20}>
              <h2 id="produits-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
                {tr("Trois façons d'encaisser,", "Three ways to get paid,")}{" "}
                <br className="hidden sm:block" />
                {tr("une seule infrastructure", "one infrastructure")}
              </h2>
            </ScrollReveal>
          </div>
          <ScrollReveal direction="up" delay={160} distance={18}>
            <p className="font-jura font-bold text-[15px] sm:text-[16px] leading-[150%] text-slate max-w-[440px]">
              {tr(
                "Au comptoir, à distance ou en ligne, avec ou sans développeur.",
                "At the counter, remotely or online, with or without a developer."
              )}
            </p>
          </ScrollReveal>
        </div>

        <SwipeRow id="produits" className="snap-row flex overflow-x-auto snap-x snap-mandatory scroll-pl-4 -mx-4 px-4 pb-3 gap-3 w-[calc(100%+32px)] md:w-full md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0 md:pb-0 md:gap-5">
          {items.map((s, idx) => {
            const card = cards[s.slug];
            return (
              <ScrollReveal key={s.slug} direction="up" delay={200 + idx * 120} distance={25} className="w-[86%] xs:w-[70%] flex-none snap-start md:w-full">
                <Link
                  href={`/solutions/${s.slug}`}
                  className="relative flex flex-col items-start bg-surface h-full p-2 pb-6 sm:pb-7 gap-5"
                  style={{
                    border: "1px solid var(--color-line)",
                    boxShadow: "0 1px 2px rgba(11, 62, 51, 0.04), 0 2px 6px rgba(11, 62, 51, 0.04), 0 18px 40px -18px rgba(11, 62, 51, 0.18)",
                    borderRadius: 22,
                    isolation: "isolate",
                  }}
                >
                  <ProductMedia slug={s.slug} tr={tr} />

                  <div className="flex flex-col items-start gap-[18px] flex-1 w-full px-4 sm:px-5 pt-1">
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex items-center h-[22px] px-2 rounded-[5px] bg-mint font-inter font-semibold text-[10px] tracking-[0.04em] text-forest">
                      {card.tag}
                    </span>
                  </span>

                  <span className="flex flex-col gap-2.5">
                    <h3 className="font-roboto font-bold text-[21px] leading-[125%] tracking-[-0.01em] text-forest">{s.name}</h3>
                    <span className="font-jura font-bold text-[14.5px] leading-[150%] text-ink-2">{s.intro}</span>
                  </span>

                  <ul className="flex flex-col gap-2">
                    {card.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <GoldDot />
                        <span className="font-inter text-[14px] leading-[145%] text-forest">{f}</span>
                      </li>
                    ))}
                  </ul>

                  <span className="mt-auto pt-2 w-full">
                    <span className="flex items-center justify-center gap-2 w-full h-[48px] rounded-[12px] bg-brand text-white font-jura font-bold text-[15px]">
                      {card.cta}
                      <Arrow />
                    </span>
                  </span>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </SwipeRow>
      </div>
    </section>
  );
}

/* ───────────── Mid-page call to action (Jèko: « Prêt à transformer votre entreprise ? ») ───────────── */
export async function MidCta() {
  const tr = await getTr();
  return (
    <section aria-labelledby="midcta-h" className="w-full bg-surface border-y border-line-2 overflow-hidden relative">
      <div className="absolute inset-y-0 right-0 w-[38%] hidden md:block woven opacity-70 pointer-events-none" aria-hidden="true" />
      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-8 xl:px-0 py-12 sm:py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <ScrollReveal direction="up" distance={18}>
          <div className="flex flex-col gap-2 max-w-[560px]">
            <h2 id="midcta-h" className="font-junge text-[26px] sm:text-[32px] leading-[115%] text-forest">
              {tr("Prêt à encaisser sans monnaie ?", "Ready to get paid without handling cash?")}
            </h2>
            <p className="font-jura font-bold text-[15px] leading-[150%] text-slate">
              {tr("Un email, un mot de passe, et le sandbox est à vous.", "An email, a password, and the sandbox is yours.")}
            </p>
          </div>
        </ScrollReveal>
        <ScrollReveal direction="up" delay={120} distance={18}>
          <div className="flex flex-col xs:flex-row gap-3">
            <SweepLink href="/inscription" solid arrow>
              {tr("Ouvrir un compte", "Open an account")}
            </SweepLink>
            <SweepLink href="/contact">{tr("Contacter le service", "Contact us")}</SweepLink>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* ───────────── Sectors (Jèko: « Stimuler la croissance dans tous les secteurs ») ───────────── */
export async function Sectors() {
  const lang = await getLang();
  const tr = await getTr();
  const sectors = sectorsFor(lang);
  return (
    <section id="secteurs" aria-labelledby="secteurs-h" className="w-full bg-cream flex justify-center py-16 sm:py-20 lg:py-[96px] px-4 sm:px-8 xl:px-0">
      <div className="w-full max-w-[1200px] flex flex-col gap-8 sm:gap-10">
        <div className="flex flex-col items-start gap-3 sm:gap-4 max-w-[640px]">
          <ScrollReveal direction="up" delay={100} distance={20}>
            <h2 id="secteurs-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
              {tr("Des boutiques aux", "From shops to")}{" "}
              <br className="hidden sm:block" />
              {tr("plateformes, un même flux", "platforms, one payment flow")}
            </h2>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={160} distance={18}>
            <p className="font-jura font-bold text-[15px] sm:text-[16px] leading-[150%] text-slate">
              {tr(
                "Chaque activité encaisse à sa façon, sur le même compte.",
                "Every business gets paid its own way, on the same account."
              )}
            </p>
          </ScrollReveal>
        </div>

        <SwipeRow id="secteurs" as="ul" className="snap-row flex overflow-x-auto snap-x snap-mandatory scroll-pl-4 -mx-4 px-4 pb-3 gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible sm:mx-0 sm:px-0 sm:pb-0 sm:gap-5">
          {sectors.map((s, i) => (
            <li key={s.key} className="w-[82%] xs:w-[64%] flex-none snap-start sm:w-auto">
              <ScrollReveal direction="up" delay={120 + (i % 3) * 90} distance={22} className="h-full">
                <article
                  className="group h-full flex flex-col bg-surface overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                  style={{ border: "1px solid var(--color-line)", borderRadius: 16, boxShadow: "0px 8px 18px rgba(21, 42, 32, 0.07)" }}
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-cream">
                    <Image
                      src={s.img}
                      alt={s.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      style={{ objectPosition: s.key === "ecommerce" ? "center 25%" : s.key === "hotels" ? "center 92%" : "center" }}
                    />
                  </div>
                  <div className="flex flex-col gap-2.5 p-5 sm:p-6 flex-1">
                    <h3 className="font-roboto font-bold text-[17px] leading-[140%] text-forest">{s.name}</h3>
                    <p className="font-jura font-bold text-[14px] leading-[150%] text-slate">{s.text}</p>
                    <p className="mt-auto pt-2 flex items-center gap-2 font-inter text-[13.5px] text-forest">
                      <span className="block rounded-[1px] bg-gold" style={{ width: 6, height: 6, transform: "rotate(45deg)" }} aria-hidden="true" />
                      {s.uses}
                    </p>
                  </div>
                </article>
              </ScrollReveal>
            </li>
          ))}
        </SwipeRow>
      </div>
    </section>
  );
}

/* ───────────── How to start (Jèko: « Comment démarrer ») ───────────── */
const steps = (tr: Tr) => [
  {
    number: "01",
    title: tr("Créez votre compte", "Create your account"),
    description: tr(
      "Email, mot de passe, nom de l'activité. Vos clés de test arrivent aussitôt.",
      "Email, password, business name. Your test keys arrive right away."
    ),
    cta: { href: "/inscription", label: tr("Ouvrir un compte", "Open an account") },
  },
  {
    number: "02",
    title: tr("Choisissez comment encaisser", "Choose how to get paid"),
    description: tr(
      "Lien de paiement, paiement en boutique ou API : à vous de choisir.",
      "Payment link, in-store payment or API: it's up to you."
    ),
    cta: { href: "/solutions/liens-de-paiement", label: tr("Créer un lien", "Create a link") },
  },
  {
    number: "03",
    title: tr("Encaissez", "Get paid"),
    description: tr(
      "Orange Money, MTN MoMo ou carte. Chaque statut suivi en direct.",
      "Orange Money, MTN MoMo or card. Every status tracked live."
    ),
    cta: { href: "/developpeurs", label: tr("Voir la documentation", "Read the docs") },
  },
];

export async function Steps() {
  const tr = await getTr();
  const STEPS = steps(tr);
  return (
    <section id="demarrer" aria-labelledby="demarrer-h" className="w-full bg-surface flex justify-center py-16 sm:py-20 lg:py-[96px] overflow-hidden">
      <div className="w-full max-w-[1200px] flex flex-col lg:flex-row items-start px-4 sm:px-8 xl:px-0 gap-10 lg:gap-20">
        <ScrollReveal direction="up" delay={50} distance={20} className="lg:w-[400px] flex-none">
          <div className="flex flex-col gap-4">
            <h2 id="demarrer-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
              {tr("De l'inscription au", "From sign-up to")}{" "}
              <br className="hidden sm:block" />
              {tr("premier encaissement", "your first payment")}
            </h2>
            <p className="font-jura font-bold text-[15px] leading-[150%] text-slate">
              {tr(
                "Pas de matériel, pas d'abonnement. L'équipe KUSA vérifie votre activité avant le passage en production.",
                "No hardware, no subscription. The KUSA team checks your business before you go live."
              )}
            </p>
          </div>
        </ScrollReveal>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
          {STEPS.map((step, idx) => (
            <li key={step.number}>
              <ScrollReveal direction="up" delay={140 + idx * 120} distance={22}>
                <div className="flex flex-col items-start gap-3 group">
                  <div className="w-full pb-3 border-b border-line">
                    <span className="font-mono text-[13px] leading-[15px] text-gold">{step.number}</span>
                  </div>
                  <h3 className="font-jura font-semibold text-[17px] leading-[145%] text-forest">{step.title}</h3>
                  <p className="font-inter text-[14px] leading-[150%] text-slate">{step.description}</p>
                  <Link href={step.cta.href} className="group inline-flex items-center gap-1.5 min-h-[44px] font-jura font-bold text-[14px] text-forest underline-offset-4 hover:underline decoration-gold">
                    {step.cta.label}
                    <Arrow />
                  </Link>
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────── Pricing teaser (original « Tarifs » block) ───────────── */
const benefits = (tr: Tr) => [
  tr("Ouverture de compte et environnement de test gratuits", "Free account opening and test environment"),
  tr("Commission uniquement sur les paiements réussis", "Commission only on successful payments"),
  tr("Liens de paiement inclus, sans limite", "Unlimited payment links included"),
  tr("Support technique en français", "Technical support in French"),
];

export async function PricingTeaser() {
  const tr = await getTr();
  const BENEFITS = benefits(tr);
  return (
    <section id="tarifs" aria-labelledby="tarifs-h" className="w-full bg-cream flex justify-center py-16 sm:py-20 lg:py-[96px] overflow-hidden">
      <div className="w-full max-w-[1000px] flex flex-col lg:flex-row items-center justify-between px-4 sm:px-8 xl:px-0 gap-10 sm:gap-14">
        <div className="flex flex-col items-start w-full lg:w-[420px] flex-none gap-4">
          <ScrollReveal direction="up" delay={100} distance={20}>
            <h2 id="tarifs-h" className="font-jura font-semibold text-[28px] sm:text-[34px] leading-[115%] text-forest">
              {tr("Une tarification simple,", "Simple pricing,")}{" "}
              <br className="hidden sm:block" />
              {tr("sans frais cachés", "no hidden fees")}
            </h2>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={160} distance={18}>
            <p className="font-inter text-[15px] leading-[150%] text-slate">
              {tr(
                "Pas d'abonnement. 1 % en boutique, 1,5 % en ligne et par lien, négociable pour les grands volumes.",
                "No subscription. 1% in store, 1.5% online and by link, negotiable for high volumes."
              )}
            </p>
          </ScrollReveal>
          <ul className="flex flex-col w-full pt-2 gap-2.5">
            {BENEFITS.map((b, i) => (
              <li key={b}>
                <ScrollReveal direction="up" delay={200 + i * 60} distance={14}>
                  <span className="flex items-center gap-2.5 min-h-[22px]">
                    <Check />
                    <span className="font-inter text-[14px] leading-[145%] text-ink-2">{b}</span>
                  </span>
                </ScrollReveal>
              </li>
            ))}
          </ul>
          <ScrollReveal direction="up" delay={460} distance={14}>
            <Link href="/tarifs" className="group mt-3 inline-flex items-center gap-2 h-[44px] px-5 rounded-full bg-brand text-white font-jura font-bold text-[14px] transition-all hover:brightness-110 active:scale-95">
              {tr("Voir les tarifs", "See pricing")}
              <Arrow />
            </Link>
          </ScrollReveal>
        </div>

        <ScrollReveal direction="left" delay={180} distance={28} duration={750} className="w-full max-w-[480px] flex-none">
          <div className="relative w-full h-[260px] sm:h-[320px] lg:h-[360px] overflow-hidden rounded-[22px] shadow-sm">
            <Image
              src="/images/pricing-collaboration.png"
              alt={tr("Deux collègues collaborant sur des ordinateurs portables", "Two colleagues working together on laptops")}
              fill
              sizes="(max-width: 1024px) 100vw, 480px"
              className="object-cover transition-transform duration-700 hover:scale-[1.03]"
            />
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* ───────────── Trust & partners (Jèko: « Nos partenaires » + « Sécurité et conformité ») ───────────── */
const trustItems = (tr: Tr) => [
  {
    t: tr("API officielles uniquement", "Official APIs only"),
    d: tr("Uniquement les API des opérateurs et des réseaux de cartes.", "Only the APIs of the mobile operators and card networks."),
  },
  {
    t: tr("Code secret jamais transmis", "PIN never shared"),
    d: tr(
      "Le client valide sur son téléphone ; KUSA ne voit jamais son code.",
      "The customer confirms on their phone; KUSA never sees their PIN."
    ),
  },
  { t: tr("Webhooks signés", "Signed webhooks"), d: tr("Chaque notification est signée en HMAC-SHA256.", "Every notification is signed with HMAC-SHA256.") },
  {
    t: tr("Test et production séparés", "Separate test and production"),
    d: tr("Clés distinctes : aucun argent réel pendant vos essais.", "Separate keys: no real money moves while you test."),
  },
];

export async function Trust() {
  const tr = await getTr();
  const TRUST = trustItems(tr);
  return (
    <section id="securite" aria-labelledby="securite-h" className="w-full bg-surface flex justify-center py-16 sm:py-20 lg:py-[96px]">
      <div className="w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 px-4 sm:px-8 xl:px-0 gap-10 lg:gap-20 items-start">
        <div className="flex flex-col gap-4">
          <ScrollReveal direction="up" delay={100} distance={20}>
            <h2 id="securite-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
              {tr("Vos clients paient avec", "Your customers pay with")}{" "}
              <br className="hidden sm:block" />
              {tr("les moyens qu'ils ont déjà", "what they already use")}
            </h2>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={160} distance={18}>
            <p className="font-jura font-bold text-[15px] sm:text-[16px] leading-[150%] text-slate max-w-[480px]">
              {tr(
                "Orange Money, MTN MoMo, Visa, Mastercard et PayPal. Tout arrive en XAF sur un seul compte.",
                "Orange Money, MTN MoMo, Visa, Mastercard and PayPal. Everything lands in XAF on one account."
              )}
            </p>
          </ScrollReveal>
          <ul className="grid grid-cols-5 gap-2 sm:grid-cols-3 sm:gap-3 pt-3 max-w-[480px] [--logo-k:0.6] sm:[--logo-k:1]">
            {PARTNERS.map((p, i) => (
              <li key={p.name}>
                <ScrollReveal direction="up" delay={200 + i * 60} distance={14}>
                  <div className="logo-tile h-[56px] sm:h-[84px] rounded-[12px] sm:rounded-[14px] bg-cream flex items-center justify-center transition-transform hover:-translate-y-0.5">
                    <Image src={p.src} alt={p.name} width={p.width * 2} height={p.height * 2} className="object-contain" style={{ width: `calc(${p.width}px * var(--logo-k))`, height: `calc(${p.height}px * var(--logo-k))` }} />
                  </div>
                </ScrollReveal>
              </li>
            ))}
          </ul>
        </div>

        <ul className="flex flex-col">
          {TRUST.map((item, i) => (
            <li key={item.t}>
              <ScrollReveal direction="up" delay={160 + i * 80} distance={18}>
                <div className="flex items-start gap-3 py-[18px] transition-transform hover:translate-x-1.5 duration-200" style={{ borderBottom: i < TRUST.length - 1 ? "1px solid var(--color-line-2)" : "none" }}>
                  <span className="flex-none pt-1.5" aria-hidden="true">
                    <span className="block rounded-[1px] bg-gold" style={{ width: 6, height: 6, transform: "rotate(45deg)" }} />
                  </span>
                  <span className="flex flex-col gap-1">
                    <h3 className="font-inter font-medium text-[15.5px] leading-[145%] text-forest">{item.t}</h3>
                    <p className="font-inter text-[14px] leading-[150%] text-slate">{item.d}</p>
                  </span>
                </div>
              </ScrollReveal>
            </li>
          ))}
          <li>
            <ScrollReveal direction="up" delay={500} distance={14}>
              <p className="mt-4 rounded-[14px] bg-cream p-4 font-inter text-[14px] leading-[155%] text-ink-2">
                {tr(
                  "KUSA est un service d'intégration technique des API de paiement officielles. Ce n'est ni un établissement de paiement, ni un PSP.",
                  "KUSA is a technical integration service for official payment APIs. It is neither a payment institution nor a PSP."
                )}
              </p>
            </ScrollReveal>
          </li>
        </ul>
      </div>
    </section>
  );
}

/* ───────────── FAQ (Jèko: « Questions fréquentes ») ───────────── */
export async function Faq({ items: itemsProp, title: titleProp }: { items?: { q: string; a: string }[]; title?: string }) {
  const lang = await getLang();
  const tr = await getTr();
  const items = itemsProp ?? faqFor(lang);
  const title = titleProp ?? tr("Questions fréquentes sur KUSA", "Frequently asked questions about KUSA");
  return (
    <section id="questions" aria-labelledby="faq-h" className="w-full bg-cream flex justify-center py-16 sm:py-20 lg:py-[96px]">
      <div className="w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-[360px_1fr] px-4 sm:px-8 xl:px-0 gap-8 lg:gap-20">
        <div className="flex flex-col gap-4 lg:sticky lg:top-[110px] self-start">
          <h2 id="faq-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
            {title}
          </h2>
          <p className="font-jura font-bold text-[15px] leading-[150%] text-slate">
            {tr("Une autre question ?", "Another question?")}{" "}
            <Link href="/contact" className="text-forest underline underline-offset-4 decoration-gold">
              {tr("Contactez le service", "Contact us")}
            </Link>
            {tr(", nous répondons en français.", ", we reply in French.")}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {items.map((f) => (
            <details key={f.q} className="faq-item group bg-surface rounded-[14px] border border-line transition-shadow open:shadow-[0px_8px_18px_rgba(21,42,32,0.07)]">
              <summary className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 min-h-[56px]">
                <span className="font-roboto font-medium text-[16px] leading-[140%] text-forest">{f.q}</span>
                <span className="faq-plus flex-none w-7 h-7 rounded-full bg-mint flex items-center justify-center text-forest" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </span>
              </summary>
              <p className="px-5 sm:px-6 pb-5 -mt-1 font-inter text-[15px] leading-[160%] text-ink-2 max-w-[680px]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────── Final call to action (original access card) ───────────── */
/* Outlined action with the fill sweeping up on hover (styles in globals.css). */
export function SweepLink({
  href,
  children,
  solid = false,
  arrow = false,
  tone,
}: {
  href: string;
  children: React.ReactNode;
  solid?: boolean;
  arrow?: boolean;
  tone?: "light";
}) {
  return (
    <Link href={href} className="btn-sweep w-full xs:w-auto" data-variant={solid ? "solid" : undefined} data-tone={tone}>
      {children}
      {arrow && (
        <svg className="btn-sweep-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 8h10M13 8 9 4M13 8l-4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </Link>
  );
}

/* ───────────── Final call to action: one oversized statement, then two actions ───────────── */
export async function FinalCta({ lines: linesProp, text: textProp }: { lines?: [string, string]; text?: string }) {
  const tr = await getTr();
  const lines = linesProp ?? [tr("Tous vos paiements,", "All your payments,"), tr("un seul compte.", "one account.")];
  const text = textProp ?? tr("Orange Money, MTN MoMo et cartes, en XAF.", "Orange Money, MTN MoMo and cards, in XAF.");
  return (
    <section aria-labelledby="final-h" className="w-full bg-cream overflow-hidden">
      <InView className="relative w-full">
        {/* Textile ground and woven corners */}
        <div className="absolute inset-0 woven opacity-40 pointer-events-none" aria-hidden="true" />
        <MotifCluster steps={8} corner="tl" seed={1} className="absolute top-0 left-0 w-[92px] sm:w-[170px] lg:w-[230px]" />
        <MotifCluster steps={8} corner="br" seed={5} className="absolute bottom-0 right-0 w-[92px] sm:w-[170px] lg:w-[230px]" />
        <MotifCluster steps={4} corner="tr" seed={2} className="hidden md:block absolute top-0 right-0 w-[72px] lg:w-[96px] opacity-70" />
      <div className="relative mx-auto w-full max-w-[1320px] px-4 sm:px-8 py-24 sm:py-28 lg:py-36 flex flex-col items-center text-center">
        <h2
          id="final-h"
          className="font-junge text-forest leading-[0.98] tracking-[-0.035em] text-balance"
          style={{ fontSize: "clamp(40px, 8.6vw, 128px)" }}
        >
          {lines.map((line, i) => (
            <span key={line} className="mask-line">
              <span style={{ "--i": i } as React.CSSProperties}>{line}</span>
            </span>
          ))}
        </h2>
        <p className="rise mt-6 sm:mt-9 font-jura font-bold text-[17px] sm:text-[21px] leading-[140%] text-forest max-w-[640px]" style={{ "--d": "260ms" } as React.CSSProperties}>
          {text}
        </p>
        <div className="rise mt-9 sm:mt-12 w-full xs:w-auto flex flex-col xs:flex-row items-stretch xs:items-center gap-3 sm:gap-4" style={{ "--d": "380ms" } as React.CSSProperties}>
          <SweepLink href="/inscription" arrow>
            {tr("Ouvrir un compte", "Open an account")}
          </SweepLink>
          <SweepLink href="/contact">{tr("Contacter le service", "Contact us")}</SweepLink>
        </div>
      </div>
      </InView>
    </section>
  );
}
