import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PillLink } from "@/components/kusa/PageHeader";
import { Arrow, Faq, FinalCta } from "@/components/kusa/home";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { faqFor } from "@/lib/content-i18n";
import { getLang, getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("Tarifs", "Pricing"),
    description: tr(
      "Pas d'abonnement : une commission uniquement sur les paiements réussis. Ouverture de compte, sandbox et liens de paiement gratuits.",
      "No subscription: a commission on successful payments only. Free account opening, sandbox and payment links."
    ),
  };
}

/* Three ways to start, from no-code to full API. */
const START_ICONS = {
  account: (
    <>
      <path d="M3 9.5 4.5 4h15L21 9.5" />
      <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12.5V20h14v-7.5" />
      <path d="M10 20v-4h4v4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  api: (
    <>
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
    </>
  ),
};

const startSteps = (tr: Tr) => [
  {
    icon: START_ICONS.account,
    title: tr("Ouvrez votre compte", "Open your account"),
    text: tr(
      "Un email et un mot de passe suffisent. Votre espace marchand est prêt en quelques minutes.",
      "An email and a password are enough. Your merchant space is ready in a few minutes."
    ),
    cta: { href: "/inscription", label: tr("Ouvrir un compte", "Open an account") },
  },
  {
    icon: START_ICONS.link,
    title: tr("Créez un lien de paiement", "Create a payment link"),
    text: tr(
      "Aucun code. Partagez le lien sur WhatsApp, par SMS ou par email, et soyez payé.",
      "No code. Share the link on WhatsApp, by SMS or by email, and get paid."
    ),
    cta: { href: "/tableau-de-bord/liens", label: tr("Créer un lien", "Create a link") },
  },
  {
    icon: START_ICONS.api,
    title: tr("Intégrez l'API", "Integrate the API"),
    text: tr(
      "Contrôle total pour les développeurs : des endpoints clairs et documentés, un sandbox gratuit.",
      "Full control for developers: clear, documented endpoints and a free sandbox."
    ),
    cta: { href: "/developpeurs", label: tr("Voir la documentation", "Read the docs") },
  },
];

/* Per-transaction rates, one table per product. */
const rateTables = (tr: Tr) => [
  {
    id: "en-ligne",
    title: tr("Paiement en ligne — 1,5 % par transaction", "Online payment — 1.5% per transaction"),
    rows: [
      [tr("Encaissement", "Collection"), "1,5 %"],
      [tr("Transfert vers Orange Money, MTN MoMo", "Transfer to Orange Money, MTN MoMo"), "1,5 %"],
      [tr("Virement bancaire", "Bank transfer"), "1 000 FCFA"],
    ],
    note: null as string | null,
  },
  {
    id: "en-boutique",
    title: tr("Paiement en boutique — 1 % par transaction", "In-store payment — 1% per transaction"),
    rows: [
      [tr("Encaissement", "Collection"), "1 %"],
      [tr("Transfert vers Orange Money, MTN MoMo", "Transfer to Orange Money, MTN MoMo"), "1 %"],
      [tr("Virement bancaire*", "Bank transfer*"), "1 000 FCFA"],
    ],
    note: tr("* Frais de virement fixes, quel que soit le montant.", "* Flat transfer fee, whatever the amount."),
  },
  {
    id: "liens",
    title: tr("Liens de paiement — 1,5 % par transaction", "Payment links — 1.5% per transaction"),
    rows: [[tr("Encaissement", "Collection"), "1,5 %"]],
    note: tr(
      "Tous les prix indiqués sont TTC et s'appliquent à chaque transaction réussie.",
      "All prices include tax and apply to each successful transaction."
    ),
  },
];

/* Picked by their French question, so both languages show the same entries. */
const PRICE_QUESTIONS = ["Combien ça coûte ?", "Comment ouvrir un compte ?", "Faut-il un site web ?", "Faut-il un développeur ?", "Comment contacter le service ?"];

export default async function TarifsPage() {
  const lang = await getLang();
  const tr = await getTr();
  const STEPS = startSteps(tr);
  const RATES = rateTables(tr);
  const faqFr = faqFor("fr");
  const PRICE_FAQ = faqFor(lang).filter((_, i) => PRICE_QUESTIONS.includes(faqFr[i].q));
  return (
    <>
      <PageHeader
        label={tr("Tarifs", "Pricing")}
        cutout={{
          src: "/images/pricing-merchant-qr.webp",
          alt: tr(
            "Commerçant souriant derrière son étal de fruits et légumes, un QR code KUSA sur le comptoir, avec Orange Money, MTN MoMo, Visa et Mastercard",
            "Smiling merchant behind his fruit and vegetable stall, a KUSA QR code on the counter, with Orange Money, MTN MoMo, Visa and Mastercard"
          ),
          width: 1200,
          height: 1311,
        }}
        title={
          <>
            {tr("Payez quand", "Pay when")}{" "}
            <br className="hidden sm:block" />
            {tr("vous encaissez", "you get paid")}
          </>
        }
        intro={tr(
          "Pas d'abonnement, pas de frais d'ouverture. 1 % par paiement réussi en boutique, 1,5 % en ligne et par lien de paiement.",
          "No subscription, no setup fee. 1% per successful in-store payment, 1.5% online and by payment link."
        )}
      >
        <div className="flex flex-col sm:flex-row gap-3.5">
          <PillLink href="/inscription">{tr("Ouvrir un compte", "Open an account")}</PillLink>
          <PillLink href="/contact?objet=Tarifs" variant="secondary">
            {tr("Demander un devis", "Request a quote")}
          </PillLink>
        </div>
      </PageHeader>

      <section aria-labelledby="taux-h" className="bg-cream py-16 sm:py-20 lg:py-[96px]">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-8 xl:px-0 flex flex-col gap-12 sm:gap-14">
          <h2 id="taux-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
            {tr("Nos tarifs par transaction", "Our per-transaction rates")}
          </h2>
          {RATES.map((t, i) => (
            <ScrollReveal key={t.id} direction="up" delay={60 + i * 80} distance={20}>
              <div className="flex flex-col gap-4">
                <h3 className="flex items-center gap-3 font-roboto font-bold text-[19px] sm:text-[22px] leading-[130%] text-forest">
                  <span className="flex-none w-[4px] self-stretch rounded-full bg-gold" aria-hidden="true" />
                  {t.title}
                </h3>
                <div
                  className="overflow-hidden rounded-[16px] bg-surface"
                  style={{ border: "1px solid var(--color-line)", boxShadow: "0 1px 2px rgba(11, 62, 51, 0.04), 0 14px 32px -18px rgba(11, 62, 51, 0.18)" }}
                >
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-brand text-white">
                        <th scope="col" className="px-5 sm:px-7 py-4 font-inter font-semibold text-[14px] sm:text-[15px]">
                          {tr("Moyen de paiement", "Payment method")}
                        </th>
                        <th scope="col" className="px-5 sm:px-7 py-4 font-inter font-semibold text-[14px] sm:text-[15px] text-right sm:text-center w-[38%]">
                          Mobile Money
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map(([label, value]) => (
                        <tr key={label} className="border-t border-line first:border-t-0">
                          <th scope="row" className="px-5 sm:px-7 py-4 sm:py-[18px] font-inter font-normal text-[14.5px] sm:text-[15.5px] leading-[145%] text-ink-2">
                            {label}
                          </th>
                          <td className="px-5 sm:px-7 py-4 sm:py-[18px] font-inter font-bold text-[15px] sm:text-[16px] text-forest tabular-nums whitespace-nowrap text-right sm:text-center">
                            {value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {t.note && <p className="font-inter text-[13.5px] leading-[155%] text-slate pl-1">{t.note}</p>}
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="demarrer-h" className="bg-surface py-16 sm:py-20 lg:py-[96px] border-t border-line-2">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-8 xl:px-0 flex flex-col gap-10 sm:gap-12">
          <div className="flex flex-col items-center text-center gap-3 max-w-[640px] mx-auto">
            <h2 id="demarrer-h" className="font-junge text-[30px] sm:text-[40px] leading-[112%] text-forest">
              {tr("Comment démarrer", "How to get started")}
            </h2>
            <p className="font-jura font-bold text-[15px] sm:text-[17px] leading-[155%] text-ink-2">
              {tr(
                "Choisissez la solution qui convient à votre activité : du lien sans code à l'intégration complète de l'API.",
                "Pick what suits your business: from a no-code link to a full API integration."
              )}
            </p>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {STEPS.map((st, i) => (
              <li key={st.title} className="h-full">
                <ScrollReveal direction="up" delay={80 + i * 100} distance={22} className="h-full">
                  <div
                    className="h-full flex flex-col items-center text-center gap-4 px-6 sm:px-8 pt-8 pb-8 rounded-[20px] bg-surface"
                    style={{
                      border: "1px solid var(--color-line)",
                      boxShadow: "0 1px 2px rgba(11, 62, 51, 0.04), 0 18px 40px -20px rgba(11, 62, 51, 0.18)",
                    }}
                  >
                    <span className="w-14 h-14 rounded-[14px] bg-mint flex items-center justify-center text-forest" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {st.icon}
                      </svg>
                    </span>
                    <h3 className="font-roboto font-bold text-[21px] leading-[125%] tracking-[-0.01em] text-forest text-balance">{st.title}</h3>
                    <p className="font-inter text-[15px] leading-[160%] text-ink-2 max-w-[300px]">{st.text}</p>
                    <Link
                      href={st.cta.href}
                      className="mt-auto inline-flex items-center gap-2 h-[44px] px-5 rounded-[10px] bg-brand text-white font-jura font-bold text-[14.5px] transition-[filter] duration-150 hover:brightness-110"
                    >
                      {st.cta.label}
                      <Arrow />
                    </Link>
                  </div>
                </ScrollReveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Faq items={PRICE_FAQ} title={tr("Questions sur les tarifs", "Pricing questions")} />
      <FinalCta />
    </>
  );
}
