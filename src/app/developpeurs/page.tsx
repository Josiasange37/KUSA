import Image from "next/image";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { MotifCluster } from "@/components/kusa/Motif";
import { CodeWindow } from "@/components/kusa/CodeWindow";
import { DocsNav, type DocsGroup } from "@/components/kusa/DocsNav";
import { Arrow } from "@/components/kusa/home";
import {
  API_BASE,
  CREATE_LINK,
  CREATE_LINK_RESPONSE,
  CREATE_PAYMENT,
  CREATE_PAYMENT_RESPONSE,
  ENDPOINTS,
  ERRORS,
  VERIFY_WEBHOOK,
  WEBHOOK_PAYLOAD,
} from "@/lib/dev";
import { CONTACT_EMAIL } from "@/lib/content";
import { getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";

export async function generateMetadata() {
  const tr = await getTr();
  return {
    title: tr("Développeurs", "Developers"),
    description: tr(
      "Documentation de l'API KUSA : authentification, sandbox, paiements Orange Money, MTN MoMo et cartes, liens de paiement, webhooks signés, référence des endpoints et des erreurs.",
      "KUSA API documentation: authentication, sandbox, Orange Money, MTN MoMo and card payments, payment links, signed webhooks, endpoint and error reference."
    ),
  };
}

const groups = (tr: Tr): DocsGroup[] => [
  {
    title: tr("Démarrer", "Get started"),
    items: [
      { id: "introduction", label: "Introduction" },
      { id: "authentification", label: tr("Authentification", "Authentication") },
      { id: "environnements", label: tr("Sandbox et production", "Sandbox and production") },
    ],
  },
  {
    title: tr("Paiements", "Payments"),
    items: [
      { id: "paiement-en-ligne", label: tr("Paiement en ligne", "Online payments") },
      { id: "liens-de-paiement", label: tr("Liens de paiement", "Payment links") },
      { id: "paiement-en-boutique", label: tr("Paiement en boutique", "In-store payments") },
      { id: "statuts", label: tr("Statuts", "Statuses") },
    ],
  },
  {
    title: "Notifications",
    items: [
      { id: "webhooks", label: "Webhooks" },
      { id: "signature", label: tr("Vérifier la signature", "Verify the signature") },
    ],
  },
  {
    title: tr("Référence", "Reference"),
    items: [
      { id: "reference", label: "Endpoints" },
      { id: "erreurs", label: tr("Erreurs", "Errors") },
      { id: "mise-en-production", label: tr("Mise en production", "Going live") },
    ],
  },
];

const explore = (tr: Tr) => [
  { href: "#introduction", title: tr("Guide de démarrage", "Getting started"), text: tr("Vos clés, l'URL de base et votre premier appel en sandbox.", "Your keys, the base URL and your first sandbox call.") },
  { href: "#paiement-en-ligne", title: tr("Paiements", "Payments"), text: tr("Un endpoint pour Orange Money, MTN MoMo et les cartes.", "One endpoint for Orange Money, MTN MoMo and cards.") },
  { href: "#liens-de-paiement", title: tr("Liens de paiement", "Payment links"), text: tr("Créez par API les liens envoyés par WhatsApp ou SMS.", "Create the links you send by WhatsApp or SMS via the API.") },
  { href: "#webhooks", title: "Webhooks", text: tr("Recevez le résultat de chaque paiement et vérifiez sa signature.", "Receive the result of every payment and verify its signature.") },
  { href: "#reference", title: tr("Référence API", "API reference"), text: tr("Toutes les routes, leurs champs et leurs réponses.", "Every route, its fields and its responses.") },
  { href: "#erreurs", title: tr("Erreurs", "Errors"), text: tr("Chaque code d'erreur, sa cause et quoi faire.", "Every error code, its cause and what to do.") },
];

const ways = (tr: Tr) => [
  {
    title: tr("Paiement en ligne", "Online payments"),
    tag: "API",
    text: tr(
      "Votre serveur crée le paiement, le client valide sur son téléphone ou sur la page carte. Vous gardez la main sur le parcours.",
      "Your server creates the payment, the customer approves on their phone or on the card page. You stay in control of the flow."
    ),
    href: "#paiement-en-ligne",
    cta: tr("Intégrer", "Integrate"),
  },
  {
    title: tr("Liens de paiement", "Payment links"),
    tag: tr("Depuis l'espace ou par API", "From the dashboard or via API"),
    text: tr(
      "Un lien partagé par WhatsApp, SMS ou email. À montant fixe pour une facture, libre pour une collecte.",
      "A link shared by WhatsApp, SMS or email. Fixed amount for an invoice, open amount for a fundraiser."
    ),
    href: "#liens-de-paiement",
    cta: tr("Créer un lien", "Create a link"),
  },
  {
    title: tr("Paiement en boutique", "In-store payments"),
    tag: tr("Au comptoir", "At the counter"),
    text: tr(
      "La caisse envoie la demande au téléphone du client, ou affiche un QR code. Aucun terminal à acheter.",
      "The till sends the request to the customer's phone, or shows a QR code. No terminal to buy."
    ),
    href: "#paiement-en-boutique",
    cta: tr("Voir le parcours", "See the flow"),
  },
];

const PARTNERS = [
  { name: "Orange Money", src: "/images/partner-orange.png", w: 40, h: 40 },
  { name: "MTN MoMo", src: "/images/partner-mtn.png", w: 68, h: 40 },
  { name: "Visa", src: "/images/partner-visa.png", w: 72, h: 32 },
  { name: "Mastercard", src: "/images/partner-mastercard.png", w: 56, h: 38 },
  { name: "PayPal", src: "/images/partner-paypal.png", w: 44, h: 40 },
];

const pricing = (tr: Tr): [string, string][] => [
  [tr("Ouverture du compte", "Account opening"), tr("Gratuite", "Free")],
  ["Sandbox", tr("Gratuit, illimité", "Free, unlimited")],
  [tr("Paiement réussi", "Successful payment"), "Commission"],
  [tr("Paiement échoué", "Failed payment"), "0 XAF"],
];

const devFaq = (tr: Tr) => [
  {
    q: tr("Quels moyens de paiement puis-je accepter ?", "Which payment methods can I accept?"),
    a: tr(
      "Orange Money, MTN Mobile Money, et les cartes Visa et Mastercard. Le champ channel choisit le moyen : orange_money, mtn_momo ou card.",
      "Orange Money, MTN Mobile Money, and Visa and Mastercard cards. The channel field picks the method: orange_money, mtn_momo or card."
    ),
  },
  {
    q: tr("Comment obtenir mes clés API ?", "How do I get my API keys?"),
    a: tr(
      "Ouvrez un compte : votre clé de test s'affiche aussitôt dans l'espace marchand, rubrique Développeurs. La clé de production arrive après la vérification de votre dossier.",
      "Open an account: your test key appears right away in the merchant dashboard, under Developers. The production key comes once your application has been verified."
    ),
  },
  {
    q: tr("Existe-t-il un environnement de test ?", "Is there a test environment?"),
    a: tr(
      "Oui. Avec une clé kusa_test_, rien n'est débité. Trois numéros de test vous permettent de simuler un succès, un échec ou une attente.",
      "Yes. With a kusa_test_ key, nothing is charged. Three test numbers let you simulate a success, a failure or a pending payment."
    ),
  },
  {
    q: tr("Comment savoir qu'un paiement a abouti ?", "How do I know a payment went through?"),
    a: tr(
      "Par le webhook : KUSA appelle votre URL dès que le statut passe à success ou failed. Vous pouvez aussi lire GET /v1/payments/{id}. Le retour du client sur votre site n'est jamais une preuve.",
      "Through the webhook: KUSA calls your URL as soon as the status changes to success or failed. You can also read GET /v1/payments/{id}. The customer returning to your site is never proof."
    ),
  },
  {
    q: tr("Comment sécuriser mes webhooks ?", "How do I secure my webhooks?"),
    a: tr(
      "Vérifiez l'en-tête KUSA-Signature : un HMAC-SHA256 du corps brut avec votre secret. Refusez toute requête dont la signature ne correspond pas.",
      "Check the KUSA-Signature header: an HMAC-SHA256 of the raw body with your secret. Reject any request whose signature does not match."
    ),
  },
  {
    q: tr("Que se passe-t-il si j'envoie deux fois la même requête ?", "What happens if I send the same request twice?"),
    a: tr(
      "Rien de plus. La reference est unique : une deuxième requête avec la même reference renvoie duplicate_reference au lieu de créer un second paiement.",
      "Nothing more. The reference is unique: a second request with the same reference returns duplicate_reference instead of creating a second payment."
    ),
  },
  {
    q: tr("Quand suis-je crédité ?", "When do I get paid out?"),
    a: tr(
      "Les paiements réussis sont reversés sur votre compte de reversement. Le rythme exact vous est confirmé à l'ouverture du compte.",
      "Successful payments are paid out to your payout account. The exact schedule is confirmed when you open your account."
    ),
  },
  {
    q: tr("Y a-t-il des limites de débit ?", "Are there rate limits?"),
    a: tr(
      "Oui, pour protéger la plateforme. Au-delà, l'API répond 429 avec un en-tête Retry-After qui indique quand réessayer.",
      "Yes, to protect the platform. Past the limit, the API responds 429 with a Retry-After header that says when to retry."
    ),
  },
];

/* English for the endpoint and error descriptions kept in French in @/lib/dev. */
const ENDPOINT_EN: Record<string, string> = {
  "POST /payments": "Create a payment (Orange Money, MTN MoMo, card)",
  "GET /payments/{id}": "Retrieve a payment and its status",
  "GET /payments": "List payments, filtered by date or status",
  "POST /payment-links": "Create a payment link",
  "GET /payment-links/{id}": "Retrieve a link and its payments",
  "POST /payment-links/{id}/disable": "Disable a link",
  "GET /balance": "Collected balance, by payment method",
};

const ERROR_EN: Record<string, string> = {
  invalid_request: "Missing or malformed field. The field at fault is named in “param”.",
  unauthorized: "Key missing, invalid or from another environment.",
  not_found: "The requested object does not exist for this account.",
  duplicate_reference: "A payment already has this “reference”. Reuse it instead of creating another one.",
  channel_unavailable: "This payment method is not enabled on your account.",
  rate_limited: "Too many requests. Retry after the delay given in “Retry-After”.",
};

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-junge text-[28px] sm:text-[34px] leading-[115%] text-forest scroll-mt-[110px]">
      <a href={`#${id}`} className="hover:underline decoration-gold underline-offset-[6px] decoration-2">
        {children}
      </a>
    </h2>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="font-roboto font-bold text-[19px] leading-[140%] text-forest mt-2">{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="font-inter text-[16px] leading-[165%] text-ink-2 max-w-[720px]">{children}</p>;
}

function Note({ children, tone = "mint" }: { children: React.ReactNode; tone?: "mint" | "gold" }) {
  return (
    <div
      className={`rounded-[14px] px-5 py-4 font-inter text-[14.5px] leading-[160%] max-w-[720px] ${
        tone === "gold" ? "bg-warn-bg text-warn-ink" : "bg-mint text-forest"
      }`}
    >
      {children}
    </div>
  );
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="flex flex-col gap-2.5 max-w-[720px]">
      {items.map((li, i) => (
        <li key={i} className="flex items-start gap-3 font-inter text-[15.5px] leading-[160%] text-ink-2">
          <span className="mt-[9px] flex-none rounded-full bg-gold" style={{ width: 5, height: 5 }} aria-hidden="true" />
          <span>{li}</span>
        </li>
      ))}
    </ul>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <>
      {/* Phones: one card per row, label above value */}
      <ul className="sm:hidden flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <li key={i} className="rounded-[14px] border border-line bg-surface px-4 py-3.5 flex flex-col gap-2">
            {r.map((c, j) => (
              <div key={j} className={j === 0 ? "font-inter text-[15px] font-medium text-forest" : "flex flex-col gap-0.5"}>
                {j === 0 ? (
                  c
                ) : (
                  <>
                    <span className="font-jura font-bold text-[12.5px] text-slate">{head[j]}</span>
                    <span className="font-inter text-[14.5px] leading-[155%] text-ink-2">{c}</span>
                  </>
                )}
              </div>
            ))}
          </li>
        ))}
      </ul>

      {/* Larger screens: a real table */}
      <div className="hidden sm:block overflow-x-auto rounded-[14px] border border-line bg-surface max-w-full" tabIndex={0}>
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="bg-surface-2">
              {head.map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-jura font-bold text-[14px] text-forest whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line align-top">
                {r.map((c, j) => (
                  <td key={j} className="px-4 py-3 font-inter text-[14px] leading-[155%] text-ink-2">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Method({ m }: { m: "GET" | "POST" }) {
  return (
    <span className={`inline-block font-mono text-[11px] font-medium px-2 py-0.5 rounded-[5px] ${m === "POST" ? "bg-warn-bg text-warn-ink" : "bg-mint text-forest"}`}>
      {m}
    </span>
  );
}

export default async function DevelopersPage() {
  const tr = await getTr();
  return (
    <>
      {/* Hero: what the API does, what this documentation covers */}
      <section className="dev-band w-full overflow-hidden">
        <MotifCluster tone="light" steps={8} corner="tl" seed={2} className="absolute top-0 left-0 w-[72px] sm:w-[160px] lg:w-[220px]" />
        <MotifCluster tone="light" steps={6} corner="br" seed={6} className="absolute bottom-0 right-0 w-[64px] sm:w-[120px] lg:w-[160px]" />
        <div className="relative z-10 mx-auto max-w-[880px] px-4 sm:px-8 py-16 sm:py-24 flex flex-col items-center text-center gap-5">
          <ScrollReveal direction="up" delay={100} distance={22}>
            <h1 className="font-jura font-bold text-[34px] sm:text-[52px] leading-[108%] tracking-[-0.01em] text-[#F0F2F2]">
              {tr("Encaissez par Mobile Money", "Accept Mobile Money")}{" "}
              <br className="hidden sm:block" />
              {tr("et carte, en une seule API", "and cards with a single API")}
            </h1>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={180} distance={18}>
            <p className="font-roboto font-light text-[16px] sm:text-[18px] leading-[155%] text-[#A1AFBA] max-w-[620px]">
              {tr(
                "KUSA réunit Orange Money, MTN MoMo et les cartes derrière une API REST. Cette documentation couvre tout : créer un paiement, être prévenu du résultat, suivre vos reversements.",
                "KUSA brings Orange Money, MTN MoMo and cards together behind one REST API. This documentation covers it all: creating a payment, getting notified of the result, tracking your payouts."
              )}
            </p>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={260} distance={18} className="w-full sm:w-auto">
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a href="#introduction" className="group inline-flex items-center justify-center gap-2 h-[48px] px-6 rounded-full bg-gold text-on-gold font-jura font-bold text-[15px] transition-all hover:brightness-105 active:scale-95">
                {tr("Commencer", "Get started")}
                <Arrow />
              </a>
              <a href="#reference" className="inline-flex items-center justify-center h-[48px] px-6 rounded-full border border-white/20 text-[#F0F2F2] font-jura font-bold text-[15px] transition-all hover:bg-white/10 active:scale-95">
                {tr("Référence API", "API reference")}
              </a>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={320} distance={14}>
            <p className="font-mono text-[12.5px] text-[#8896A4] break-all">
              {tr("URL de base", "Base URL")} · <span className="text-[#CED6DB]">{API_BASE}</span>
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* One request */}
      <section aria-labelledby="une-requete" className="bg-cream py-16 sm:py-20">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-8 xl:px-0 flex flex-col gap-8">
          <div className="max-w-[640px] flex flex-col gap-3">
            <h2 id="une-requete" className="font-junge text-[30px] sm:text-[38px] leading-[112%] text-forest">
              {tr("Encaisser tient en une seule requête", "Getting paid takes a single request")}
            </h2>
            <p className="font-jura font-semibold text-[16px] sm:text-[17px] leading-[155%] text-slate">
              {tr(
                "Votre serveur crée le paiement. Le client reçoit la demande sur son téléphone et valide avec son code. KUSA appelle votre webhook avec le résultat.",
                "Your server creates the payment. The customer gets the request on their phone and approves with their PIN. KUSA calls your webhook with the result."
              )}
            </p>
          </div>
          <ScrollReveal direction="up" delay={80} distance={24}>
            <CodeWindow title="POST /v1/payments" samples={CREATE_PAYMENT} response={CREATE_PAYMENT_RESPONSE} responseLabel={tr("Réponse 201", "Response 201")} split />
          </ScrollReveal>
        </div>
      </section>

      {/* Three ways, same keys */}
      <section aria-labelledby="trois-facons" className="bg-surface py-16 sm:py-20 border-y border-line">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-8 xl:px-0 flex flex-col gap-8">
          <div className="max-w-[640px] flex flex-col gap-3">
            <h2 id="trois-facons" className="font-junge text-[30px] sm:text-[38px] leading-[112%] text-forest">
              {tr("Trois façons d'encaisser", "Three ways to get paid")}
            </h2>
            <p className="font-jura font-semibold text-[16px] sm:text-[17px] leading-[155%] text-slate">
              {tr("Le même compte, les mêmes clés. Seule l'expérience du client change.", "Same account, same keys. Only the customer experience changes.")}
            </p>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ways(tr).map((w, i) => (
              <li key={w.title}>
                <ScrollReveal direction="up" delay={80 + i * 90} distance={20} className="h-full">
                  <a href={w.href} className="group relative h-full flex flex-col gap-3 p-6 rounded-[18px] bg-cream border border-line overflow-hidden transition-all hover:-translate-y-1 hover:border-forest/25">
                    <span className="absolute top-0 right-0 w-[56px] h-[54px] overflow-hidden rounded-tr-[18px]" aria-hidden="true">
                      <Image src="/images/product-pattern-motif.png" alt="" width={112} height={108} className="w-full h-full object-cover" />
                    </span>
                    <span>
                      <span className="block font-roboto font-bold text-[18px] text-forest">{w.title}</span>
                      <span className="block font-jura font-bold text-[13.5px] text-gold mt-0.5">{w.tag}</span>
                    </span>
                    <span className="font-inter text-[15px] leading-[160%] text-ink-2">{w.text}</span>
                    <span className="mt-auto pt-1 inline-flex items-center gap-1.5 font-jura font-bold text-[14px] text-forest">
                      {w.cta}
                      <Arrow />
                    </span>
                  </a>
                </ScrollReveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Partners + pricing, side by side */}
      <section aria-label={tr("Partenaires et tarifs", "Partners and pricing")} className="bg-cream py-16 sm:py-20">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="font-junge text-[30px] sm:text-[34px] leading-[112%] text-forest">{tr("Nos partenaires", "Our partners")}</h2>
              <p className="font-jura font-semibold text-[16px] leading-[155%] text-slate">
                {tr(
                  "Vos clients paient avec ce qu'ils ont déjà. Vous n'intégrez qu'une seule API.",
                  "Your customers pay with what they already have. You integrate just one API."
                )}
              </p>
            </div>
            <ul className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-3 [--logo-k:0.8] sm:[--logo-k:1]">
              {PARTNERS.map((p) => (
                <li key={p.name} className="logo-tile h-[72px] rounded-[14px] bg-surface border border-line flex items-center justify-center">
                  <Image src={p.src} alt={p.name} width={p.w * 2} height={p.h * 2} className="object-contain" style={{ width: `calc(${p.w}px * var(--logo-k))`, height: `calc(${p.h}px * var(--logo-k))` }} />
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="font-junge text-[30px] sm:text-[34px] leading-[112%] text-forest">{tr("Tarifs", "Pricing")}</h2>
              <p className="font-jura font-semibold text-[16px] leading-[155%] text-slate">
                {tr(
                  "Une commission sur chaque paiement réussi. Rien sur un paiement qui échoue, pas d'abonnement, pas de frais d'ouverture.",
                  "A commission on each successful payment. Nothing on a failed payment, no subscription, no setup fee."
                )}
              </p>
            </div>
            <dl className="rounded-[18px] bg-surface border border-line">
              {pricing(tr).map(([k, v], i) => (
                <div key={k} className={`flex items-center justify-between gap-4 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                  <dt className="font-inter font-medium text-[15px] text-forest">{k}</dt>
                  <dd className="font-jura font-bold text-[14.5px] text-slate text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="font-inter text-[13.5px] text-slate">
              {tr("1,5 % par paiement en ligne réussi, 1 % en boutique.", "1.5% per successful online payment, 1% in store.")}{" "}
              <Link href="/tarifs" className="text-forest underline underline-offset-4 decoration-gold">
                {tr("Voir les tarifs", "See pricing")}
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Explore the documentation */}
      <section aria-labelledby="explorer-h" className="bg-surface border-y border-line">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-8 xl:px-0 py-14 sm:py-16">
          <h2 id="explorer-h" className="font-junge text-[28px] sm:text-[32px] leading-[112%] text-forest mb-6">
            {tr("Explorer la documentation", "Explore the documentation")}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {explore(tr).map((e, i) => (
              <li key={e.href}>
                <ScrollReveal direction="up" delay={60 + i * 60} distance={16} className="h-full">
                  <a href={e.href} className="group h-full flex flex-col gap-1.5 p-5 rounded-[16px] bg-cream border border-line transition-all duration-300 hover:-translate-y-1 hover:border-forest/25">
                    <span className="font-roboto font-bold text-[16px] text-forest flex items-center gap-1.5">
                      {e.title}
                      <Arrow />
                    </span>
                    <span className="font-inter text-[14px] leading-[155%] text-slate">{e.text}</span>
                  </a>
                </ScrollReveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Docs body */}
      <div className="bg-cream">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 xl:px-0 pb-10 sm:pb-14 lg:pt-14 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-6 lg:gap-14">
          <aside>
            <DocsNav groups={groups(tr)} />
          </aside>

          <article className="prose-kusa flex flex-col gap-16 sm:gap-20 min-w-0">
            <Note tone="gold">
              {tr(
                "Documentation en version préliminaire. Les clés d'API sont délivrées à l'ouverture du compte ; les noms de champs peuvent encore évoluer avant la mise en production.",
                "Preliminary documentation. API keys are issued when you open your account; field names may still change before going live."
              )}
            </Note>

            <section className="flex flex-col gap-5" aria-labelledby="introduction">
              <H2 id="introduction">Introduction</H2>
              <P>
                {tr(
                  "L'API KUSA est une API REST. Elle reçoit et renvoie du JSON, utilise les codes HTTP standards et s'authentifie par clé secrète. Une seule intégration couvre Orange Money, MTN Mobile Money et les cartes Visa et Mastercard.",
                  "The KUSA API is a REST API. It accepts and returns JSON, uses standard HTTP status codes and authenticates with a secret key. One integration covers Orange Money, MTN Mobile Money and Visa and Mastercard cards."
                )}
              </P>
              <Bullets
                items={[
                  <>{tr("Les montants sont des entiers en XAF :", "Amounts are integers in XAF:")} <code>15000</code> {tr("pour 15 000 FCFA.", "for 15,000 FCFA.")}</>,
                  <>{tr("Les dates sont au format ISO 8601, en UTC :", "Dates use the ISO 8601 format, in UTC:")} <code>2026-11-02T09:14:05Z</code>.</>,
                  <>{tr("Chaque paiement porte votre", "Every payment carries your")} <code>reference</code>{tr(", unique : la même référence ne crée jamais deux paiements.", ", which is unique: the same reference never creates two payments.")}</>,
                  <>{tr("Un paiement n'a que trois statuts :", "A payment has only three statuses:")} <code>pending</code>, <code>success</code>, <code>failed</code>.</>,
                ]}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="authentification">
              <H2 id="authentification">{tr("Authentification", "Authentication")}</H2>
              <P>
                {tr("Chaque requête porte votre clé secrète dans l'en-tête", "Every request carries your secret key in the")} <code>Authorization</code>
                {tr(
                  ". Vos clés sont dans votre espace KUSA, rubrique Développeurs, dès la création du compte.",
                  " header. Your keys are in your KUSA dashboard, under Developers, as soon as your account is created."
                )}
              </P>
              <CodeWindow title={tr("En-tête", "Header")} samples={[{ label: "HTTP", code: "Authorization: Bearer kusa_test_4eC39HqLyjWDarjtT1zdp7dc" }]} />
              <Note>
                {tr(
                  "La clé secrète reste sur votre serveur. Ne la placez jamais dans une application mobile, un site statique ou un dépôt Git. En cas de fuite, régénérez-la depuis votre espace : l'ancienne cesse de fonctionner immédiatement.",
                  "Your secret key stays on your server. Never put it in a mobile app, a static site or a Git repository. If it leaks, regenerate it from your dashboard: the old one stops working immediately."
                )}
              </Note>
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="environnements">
              <H2 id="environnements">{tr("Sandbox et production", "Sandbox and production")}</H2>
              <P>
                {tr(
                  "Le préfixe de la clé choisit l'environnement. Même URL, mêmes endpoints, mêmes réponses : seul l'argent change.",
                  "The key prefix selects the environment. Same URL, same endpoints, same responses: only the money changes."
                )}
              </P>
              <Table
                head={[tr("Environnement", "Environment"), tr("Préfixe de clé", "Key prefix"), tr("Argent réel", "Real money"), tr("Disponible", "Available")]}
                rows={[
                  ["Sandbox", <code key="t">kusa_test_</code>, tr("Non", "No"), tr("Dès l'ouverture du compte", "As soon as you open your account")],
                  ["Production", <code key="l">kusa_live_</code>, tr("Oui", "Yes"), tr("Après validation de votre dossier", "Once your application is approved")],
                ]}
              />
              <H3>{tr("Simuler un résultat en sandbox", "Simulate an outcome in sandbox")}</H3>
              <P>{tr("En sandbox, le numéro du client décide de l'issue du paiement :", "In sandbox, the customer's phone number decides the payment outcome:")}</P>
              <Table
                head={[tr("Numéro de test", "Test number"), tr("Résultat", "Result")]}
                rows={[
                  [<code key="a">+237690000000</code>, <><code>success</code> {tr("après quelques secondes", "after a few seconds")}</>],
                  [<code key="b">+237690000001</code>, <><code>failed</code>{tr(" : solde insuffisant", ": insufficient balance")}</>],
                  [<code key="c">+237690000002</code>, <>{tr("reste", "stays")} <code>pending</code>{tr(" : le client ne valide pas", ": the customer does not approve")}</>],
                ]}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="paiement-en-ligne">
              <H2 id="paiement-en-ligne">{tr("Paiement en ligne", "Online payments")}</H2>
              <P>
                {tr(
                  "Créez un paiement avec le montant, le moyen de paiement et le numéro du client. Pour Orange Money et MTN MoMo, le client reçoit une demande sur son téléphone et valide avec son code secret. Pour une carte, la réponse contient une",
                  "Create a payment with the amount, the payment method and the customer's number. For Orange Money and MTN MoMo, the customer gets a request on their phone and approves with their PIN. For a card, the response contains a"
                )}{" "}
                <code>redirect_url</code> {tr("vers la page de paiement sécurisée.", "to the secure payment page.")}
              </P>
              <CodeWindow title="POST /v1/payments" samples={CREATE_PAYMENT} response={CREATE_PAYMENT_RESPONSE} responseLabel={tr("Réponse 201", "Response 201")} />
              <Table
                head={[tr("Champ", "Field"), "Type", "Description"]}
                rows={[
                  [<code key="1">amount</code>, tr("entier", "integer"), tr("Montant en XAF, 100 minimum.", "Amount in XAF, minimum 100.")],
                  [<code key="2">currency</code>, tr("texte", "string"), <>{tr("Toujours", "Always")} <code>XAF</code>.</>],
                  [<code key="3">channel</code>, tr("texte", "string"), <><code>orange_money</code>, <code>mtn_momo</code> {tr("ou", "or")} <code>card</code>.</>],
                  [<code key="4">customer.phone</code>, tr("texte", "string"), tr("Numéro du client au format international. Requis pour le Mobile Money.", "Customer's number in international format. Required for Mobile Money.")],
                  [<code key="5">reference</code>, tr("texte", "string"), tr("Votre identifiant de commande, unique par paiement.", "Your order ID, unique per payment.")],
                  [<code key="6">callback_url</code>, "URL", tr("Facultatif. Remplace l'URL de webhook du compte pour ce paiement.", "Optional. Overrides the account's webhook URL for this payment.")],
                ]}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="liens-de-paiement">
              <H2 id="liens-de-paiement">{tr("Liens de paiement", "Payment links")}</H2>
              <P>
                {tr(
                  "Un lien de paiement s'envoie par WhatsApp, SMS ou email ; le client choisit son moyen de paiement sur la page KUSA. Créez-les depuis votre espace sans code, ou par API pour les générer automatiquement pour une facture ou une réservation.",
                  "A payment link is sent by WhatsApp, SMS or email; the customer picks their payment method on the KUSA page. Create links from your dashboard with no code, or via the API to generate them automatically for an invoice or a booking."
                )}
              </P>
              <CodeWindow title="POST /v1/payment-links" samples={CREATE_LINK} response={CREATE_LINK_RESPONSE} responseLabel={tr("Réponse 201", "Response 201")} />
              <P>
                {tr("Sans", "Without")} <code>amount</code>
                {tr(
                  ", le client saisit lui-même le montant. Chaque paiement reçu sur le lien déclenche le même webhook qu'un paiement en ligne.",
                  ", the customer enters the amount. Every payment received through the link triggers the same webhook as an online payment."
                )}
              </P>
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="paiement-en-boutique">
              <H2 id="paiement-en-boutique">{tr("Paiement en boutique", "In-store payments")}</H2>
              <P>
                {tr(
                  "Au comptoir, deux façons d'encaisser depuis votre logiciel de caisse : envoyer la demande sur le téléphone du client avec",
                  "At the counter, two ways to get paid from your point-of-sale software: send the request to the customer's phone with"
                )}{" "}
                <code>POST /v1/payments</code>
                {tr(
                  ", ou afficher le QR code d'un lien de paiement à montant fixe. Dans les deux cas, la caisse suit le statut par webhook ou avec",
                  ", or display the QR code of a fixed-amount payment link. Either way, the till tracks the status by webhook or with"
                )}{" "}
                <code>GET /v1/payments/{"{id}"}</code>.
              </P>
              <Note>
                {tr(
                  "Sans logiciel de caisse, tout se fait depuis l'espace KUSA sur le téléphone du commerçant. Aucun terminal à acheter.",
                  "Without point-of-sale software, everything runs from the KUSA dashboard on the merchant's phone. No terminal to buy."
                )}
              </Note>
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="statuts">
              <H2 id="statuts">{tr("Statuts", "Statuses")}</H2>
              <Table
                head={[tr("Statut", "Status"), tr("Signification", "Meaning"), tr("Que faire", "What to do")]}
                rows={[
                  [<code key="p">pending</code>, tr("Le client n'a pas encore validé.", "The customer has not approved yet."), tr("Attendre le webhook. Ne pas livrer.", "Wait for the webhook. Do not deliver.")],
                  [<code key="s">success</code>, tr("L'argent est encaissé.", "The money has been collected."), tr("Livrer la commande. Statut définitif.", "Deliver the order. Final status.")],
                  [<code key="f">failed</code>, tr("Refusé, expiré ou annulé par le client.", "Declined, expired or cancelled by the customer."), tr("Proposer de payer à nouveau. Statut définitif.", "Offer to pay again. Final status.")],
                ]}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="webhooks">
              <H2 id="webhooks">Webhooks</H2>
              <P>
                {tr("Quand un paiement change de statut, KUSA envoie un", "When a payment changes status, KUSA sends a")} <code>POST</code>{" "}
                {tr("à l'URL de webhook de votre compte. Événements :", "to your account's webhook URL. Events:")} <code>payment.succeeded</code>, <code>payment.failed</code>,{" "}
                <code>payment_link.paid</code>.
              </P>
              <CodeWindow title={tr("Notification reçue", "Notification received")} samples={[{ label: "HTTP", code: WEBHOOK_PAYLOAD }]} />
              <Bullets
                items={[
                  tr("Répondez 2xx en moins de 10 secondes, puis traitez la notification en arrière-plan.", "Respond with a 2xx within 10 seconds, then process the notification in the background."),
                  tr("Sans réponse 2xx, KUSA réessaie jusqu'à trois fois, avec un délai croissant.", "Without a 2xx response, KUSA retries up to three times, with increasing delays."),
                  tr("Traitez chaque notification de façon idempotente : la même peut arriver deux fois.", "Handle every notification idempotently: the same one can arrive twice."),
                  tr("Le retour du client sur votre page de succès n'est jamais une preuve de paiement.", "The customer landing on your success page is never proof of payment."),
                ]}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="signature">
              <H2 id="signature">{tr("Vérifier la signature", "Verify the signature")}</H2>
              <P>
                {tr("L'en-tête", "The")} <code>KUSA-Signature</code>{" "}
                {tr("contient un horodatage", "header contains a timestamp")} <code>t</code> {tr("et une signature", "and a signature")}{" "}
                <code>v1</code>
                {tr(" : un HMAC-SHA256 de", ": an HMAC-SHA256 of")} <code>{tr("t.corps_brut", "t.raw_body")}</code>{" "}
                {tr(
                  "avec le secret de webhook de votre compte. Calculez-le sur le corps brut, avant tout parsing JSON.",
                  "with your account's webhook secret. Compute it on the raw body, before any JSON parsing."
                )}
              </P>
              <CodeWindow title={tr("Vérification", "Verification")} samples={VERIFY_WEBHOOK} />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="reference">
              <H2 id="reference">Endpoints</H2>
              <P>
                {tr("Toutes les routes sont relatives à", "All routes are relative to")} <code>{API_BASE}</code>.
              </P>
              <Table
                head={[tr("Méthode", "Method"), "Route", tr("Rôle", "Purpose")]}
                rows={ENDPOINTS.map((e) => [<Method key="m" m={e.method} />, <code key="p">{e.path}</code>, tr(e.desc, ENDPOINT_EN[`${e.method} ${e.path}`] ?? e.desc)])}
              />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="erreurs">
              <H2 id="erreurs">{tr("Erreurs", "Errors")}</H2>
              <P>{tr("Une erreur renvoie un code HTTP 4xx ou 5xx et un objet au même format :", "An error returns an HTTP 4xx or 5xx status and an object in the same format:")}</P>
              <CodeWindow
                title={tr("Réponse 400", "Response 400")}
                samples={[
                  {
                    label: "JSON",
                    code: `{\n  "error": {\n    "code": "invalid_request",\n    "message": "${tr("Le champ amount doit être un entier.", "The amount field must be an integer.")}",\n    "param": "amount"\n  }\n}`,
                  },
                ]}
              />
              <Table head={["Code", "HTTP", "Cause"]} rows={ERRORS.map((e) => [<code key="c">{e.code}</code>, String(e.http), tr(e.desc, ERROR_EN[e.code] ?? e.desc)])} />
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="mise-en-production">
              <H2 id="mise-en-production">{tr("Mise en production", "Going live")}</H2>
              <ol className="flex flex-col gap-3 max-w-[720px]">
                {[
                  tr("Votre dossier est validé par l'équipe KUSA : vous recevez un email.", "The KUSA team approves your application: you receive an email."),
                  tr("Vous remplacez la clé kusa_test_ par votre clé kusa_live_, côté serveur uniquement.", "You replace the kusa_test_ key with your kusa_live_ key, on the server side only."),
                  tr("Votre URL de webhook de production est en HTTPS et vérifie la signature.", "Your production webhook URL uses HTTPS and verifies the signature."),
                  tr("Vous avez testé les trois issues en sandbox : success, failed et pending.", "You have tested all three outcomes in sandbox: success, failed and pending."),
                ].map((t, i) => (
                  <li key={t} className="flex items-start gap-3.5 font-inter text-[15.5px] leading-[160%] text-ink-2">
                    <span className="flex-none font-mono text-[13px] text-gold pt-[3px]">{String(i + 1).padStart(2, "0")}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>

            </section>
          </article>
        </div>
      </div>

      {/* Developer FAQ */}
      <section aria-labelledby="dev-faq" className="bg-surface border-t border-line py-16 sm:py-20">
        <div className="mx-auto max-w-[760px] px-4 sm:px-8">
          <h2 id="dev-faq" className="font-junge text-[30px] sm:text-[36px] leading-[112%] text-forest text-center mb-8">
            {tr("Questions fréquentes", "Frequently asked questions")}
          </h2>
          <div className="flex flex-col">
            {devFaq(tr).map((f) => (
              <details key={f.q} className="faq-item border-b border-line">
                <summary className="flex items-center justify-between gap-4 min-h-[60px] py-4">
                  <span className="font-roboto font-medium text-[16px] text-forest">{f.q}</span>
                  <span className="faq-plus flex-none w-7 h-7 rounded-full bg-mint flex items-center justify-center text-forest" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <p className="pb-5 -mt-1 font-inter text-[15px] leading-[165%] text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* First call */}
      <section aria-labelledby="premier-appel" className="dev-band overflow-hidden py-16 sm:py-24">
        <MotifCluster tone="light" steps={7} corner="tr" seed={3} className="absolute top-0 right-0 w-[64px] sm:w-[140px] lg:w-[180px]" />
        <MotifCluster tone="light" steps={5} corner="bl" seed={5} className="absolute bottom-0 left-0 w-[56px] sm:w-[100px] lg:w-[120px]" />
        <div className="relative z-10 mx-auto max-w-[640px] px-4 sm:px-8 flex flex-col items-center text-center gap-4">
          <h2 id="premier-appel" className="font-jura font-bold text-[30px] sm:text-[40px] leading-[110%] text-[#F0F2F2]">
            {tr("Votre premier appel", "Your first call")}
          </h2>
          <p className="font-roboto font-light text-[16px] sm:text-[17px] leading-[155%] text-[#A1AFBA]">
            {tr(
              "Ouvrez un compte, copiez votre clé de test et faites votre premier paiement en sandbox. Sans argent réel.",
              "Open an account, copy your test key and make your first sandbox payment. No real money involved."
            )}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full sm:w-auto">
            <Link href="/inscription" className="inline-flex items-center justify-center h-[48px] px-6 rounded-full bg-gold text-on-gold font-jura font-bold text-[15px] transition-all hover:brightness-105 active:scale-95">
              {tr("Obtenir ma clé de test", "Get my test key")}
            </Link>
            <a href="#introduction" className="inline-flex items-center justify-center h-[48px] px-6 rounded-full border border-white/20 text-[#F0F2F2] font-jura font-bold text-[15px] transition-all hover:bg-white/10 active:scale-95">
              {tr("Lire le guide", "Read the guide")}
            </a>
          </div>
          <p className="font-inter text-[13.5px] text-[#91A0AB] pt-1">
            {tr("Une question sur l'intégration ?", "A question about the integration?")}{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#F0F2F2] underline underline-offset-4 decoration-gold">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </section>
    </>
  );
}
