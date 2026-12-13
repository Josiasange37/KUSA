import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader, PillLink } from "@/components/kusa/PageHeader";
import { FinalCta } from "@/components/kusa/home";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { InView } from "@/components/kusa/InView";
import { MotifCluster } from "@/components/kusa/Motif";
import { getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("À propos", "About"),
    description: tr(
      "KUSA, par Freemo : l'infrastructure de paiement des commerces et entreprises du Cameroun.",
      "KUSA, by Freemo: the payment infrastructure for shops and businesses in Cameroon."
    ),
  };
}

const principles = (tr: Tr) => [
  {
    t: tr("Simple pour le commerçant", "Simple for merchants"),
    d: tr(
      "Un email, un mot de passe, et l'espace KUSA s'utilise depuis un téléphone. Pas de matériel à acheter.",
      "An email, a password, and your KUSA dashboard works from a phone. No equipment to buy."
    ),
  },
  {
    t: tr("Sérieux pour les développeurs", "Solid for developers"),
    d: tr(
      "REST et JSON, statuts normalisés, webhooks signés, sandbox sans argent réel.",
      "REST and JSON, standard statuses, signed webhooks, a sandbox with no real money."
    ),
  },
  {
    t: tr("Clair sur ce que nous sommes", "Clear about what we are"),
    d: tr(
      "KUSA est un service d'intégration technique des API de paiement officielles. Ce n'est ni un établissement de paiement, ni un PSP.",
      "KUSA is a technical integration service for official payment APIs. It is neither a payment institution nor a PSP."
    ),
  },
  {
    t: tr("Joignable, en français", "Reachable, in French"),
    d: tr(
      "Une question, une démo, un problème : le service répond par email, en français.",
      "A question, a demo, a problem: the team replies by email, in French."
    ),
  },
];

export default async function AboutPage() {
  const tr = await getTr();
  const PRINCIPLES = principles(tr);
  return (
    <>
      <PageHeader
        label={tr("À propos", "About")}
        title={
          <>
            {tr("Fait pour les", "Built for")}{" "}
            <br className="hidden sm:block" />
            {tr("commerces africains", "African businesses")}
          </>
        }
        intro={tr(
          "KUSA est construit par Freemo pour que chaque commerce, du snack de quartier au supermarché, encaisse aussi simplement qu'un grand groupe.",
          "Freemo builds KUSA so that every business, from the neighbourhood snack bar to the supermarket, can take payments as easily as a big company."
        )}
        image={{
          src: "/images/quartier-bonadibong-douala-01.jpg",
          alt: tr("Immeubles du quartier Bonadibong à Douala sous un ciel bleu", "Buildings in the Bonadibong neighbourhood of Douala under a blue sky"),
          position: "center 70%",
        }}
      >
        <div className="flex flex-col sm:flex-row gap-3.5">
          <PillLink href="/inscription">{tr("Ouvrir un compte", "Open an account")}</PillLink>
          <PillLink href="/contact" variant="secondary">
            {tr("Contacter le service", "Contact us")}
          </PillLink>
        </div>
      </PageHeader>

      <section aria-labelledby="pourquoi-h" className="bg-surface py-16 sm:py-20 lg:py-[96px] border-t border-line-2">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
          <ScrollReveal direction="right" delay={80} distance={28} duration={800}>
            <div className="relative w-full aspect-[4/3] overflow-hidden rounded-[24px] sm:rounded-[36px] lg:rounded-[55px] shadow-sm">
              <Image
                src="/images/cameroon-market-in-yaounde.jpg"
                alt={tr("Allée du marché général de Yaoundé, étals de fruits et de légumes", "An aisle of the Yaoundé central market, with fruit and vegetable stalls")}
                fill
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
                style={{ objectPosition: "center 60%" }}
              />
            </div>
          </ScrollReveal>
          <div className="flex flex-col gap-4">
            <h2 id="pourquoi-h" className="font-junge text-[28px] sm:text-[36px] leading-[115%] text-forest">
              {tr("Trois caisses", "Three tills")}{" "}
              <br className="hidden sm:block" />
              {tr("deviennent une", "become one")}
            </h2>
            <p className="font-jura font-bold text-[16px] leading-[155%] text-slate">
              {tr(
                "Au Cameroun, les clients paient avec Orange Money, MTN MoMo, parfois une carte. Pour le commerçant, cela veut dire plusieurs comptes, plusieurs relevés et des soirées de rapprochement.",
                "In Cameroon, customers pay with Orange Money, MTN MoMo, sometimes a card. For merchants, that means several accounts, several statements and evenings spent reconciling."
              )}
            </p>
            <p className="font-inter text-[16px] leading-[160%] text-ink-2">
              {tr(
                "KUSA réunit ces moyens de paiement derrière un seul compte et une seule API. Le commerçant encaisse au comptoir, par lien ou sur son site, et retrouve tout au même endroit.",
                "KUSA brings these payment methods together behind one account and one API. Merchants get paid at the counter, by link or on their website, and find everything in one place."
              )}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="principes-h" className="api-band w-full overflow-hidden">
        <InView className="relative w-full">
          {/* Same woven motif as the API section and the closing call to action */}
          <MotifCluster tone="light" steps={8} corner="tr" seed={3} className="absolute top-0 right-0 w-[72px] sm:w-[170px] lg:w-[220px]" />

          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-8 xl:px-0 py-24 sm:py-28 lg:py-[128px] grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-12 lg:gap-20">
            <h2 id="principes-h" className="font-junge text-[32px] sm:text-[42px] lg:text-[48px] leading-[108%] tracking-[-0.02em] text-[#F3F4F1]">
              <span className="mask-line">
                <span>{tr("Ce qui", "What")}</span>
              </span>
              <span className="mask-line">
                <span style={{ "--i": 1 } as React.CSSProperties}>{tr("nous guide", "guides us")}</span>
              </span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-10">
              {PRINCIPLES.map((p, i) => (
                <li key={p.t} className="rise flex gap-3.5" style={{ "--d": `${200 + i * 90}ms` } as React.CSSProperties}>
                  <svg width="14" height="14" viewBox="0 0 12 12" className="flex-none mt-[6px]" aria-hidden="true">
                    <polygon points="0,0 0,12 12,12" fill="#DBAE40" />
                  </svg>
                  <span className="flex flex-col gap-2">
                    <h3 className="font-jura font-bold text-[18px] leading-[135%] text-[#F3F4F1]">{p.t}</h3>
                    <p className="font-inter text-[15px] leading-[160%] text-[#A9BDBA]">{p.d}</p>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </InView>
      </section>

      <FinalCta
        lines={[tr("Une question ?", "A question?"), tr("Écrivez-nous.", "Write to us.")]}
        text={tr("Démo, tarifs, intégration : le service KUSA vous répond en français.", "Demo, pricing, integration: the KUSA team replies in French.")}
      />
    </>
  );
}
