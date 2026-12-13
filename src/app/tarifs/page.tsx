import type { Metadata } from "next";
import { PageHeader, PillLink } from "@/components/kusa/PageHeader";
import { Faq, FinalCta } from "@/components/kusa/home";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { GetStarted } from "@/components/kusa/GetStarted";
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

      <GetStarted tr={tr} />

      <Faq items={PRICE_FAQ} title={tr("Questions sur les tarifs", "Pricing questions")} />
      <FinalCta />
    </>
  );
}
