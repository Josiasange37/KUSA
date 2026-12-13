import Image from "next/image";
import type { Tr } from "@/lib/i18n";
import { InView } from "@/components/kusa/InView";

/* Paiement en ligne: KUSA's fees and payout rhythm next to the market's.
   KUSA's figures are the published rates (see /tarifs). */

// À CONFIRMER : fourchettes du marché camerounais, provisoires, à vérifier avant mise en ligne.
const MARKET = {
  collect: "1,5 – 3 %",
  transfer: "1,5 – 2 %",
  payout: { fr: "J+1 à J+3", en: "D+1 to D+3" },
};

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-jura font-bold text-[12px] sm:text-[13px] text-brand">
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill="currentColor" />
        <path d="m4.8 8.2 2.1 2 4.3-4.4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </span>
  );
}

export function WhyKusa({ tr }: { tr: Tr }) {
  const lowest = tr("Au plus bas du marché", "Lowest in the market");
  const rows = [
    {
      k: tr("Mobile Money (encaissement)", "Mobile Money (collection)"),
      sub: tr("Frais par transaction", "Fee per transaction"),
      kusa: "1,5 %",
      badge: lowest,
      market: MARKET.collect,
    },
    {
      k: tr("Mobile Money (transfert)", "Mobile Money (transfer)"),
      sub: tr("Frais par transaction", "Fee per transaction"),
      kusa: "1,5 %",
      badge: lowest,
      market: MARKET.transfer,
    },
    {
      k: tr("Délai de reversement", "Payout delay"),
      sub: tr("Quand vous êtes payé", "When you get paid"),
      kusa: tr("Chaque matin", "Every morning"),
      badge: tr("J+1, sans demande", "D+1, nothing to request"),
      market: tr(MARKET.payout.fr, MARKET.payout.en),
    },
  ];

  return (
    <section aria-labelledby="pourquoi-h" className="bg-cream py-16 sm:py-20 lg:py-[96px]">
      <InView className="mx-auto max-w-[1080px] px-4 sm:px-8 xl:px-0 flex flex-col gap-10 sm:gap-14">
        <h2 id="pourquoi-h" className="mask-line text-center font-junge text-[30px] sm:text-[40px] lg:text-[46px] leading-[112%] tracking-[-0.02em] text-forest">
          <span>{tr("Pourquoi KUSA est le bon choix", "Why KUSA is the right choice")}</span>
        </h2>

        <div className="rise" style={{ "--d": "160ms" } as React.CSSProperties}>
          <table className="w-full table-fixed border-collapse">
            <caption className="sr-only">
              {tr("Frais et délai de reversement de KUSA comparés à la moyenne du marché", "KUSA's fees and payout delay compared with the market average")}
            </caption>
            <colgroup>
              <col className="w-[40%] sm:w-[44%]" />
              <col className="w-[30%] sm:w-[28%]" />
              <col className="w-[30%] sm:w-[28%]" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className="text-left align-bottom pb-5 sm:pb-6 pr-3 font-jura font-bold text-[15px] sm:text-[19px] text-forest">
                  {tr("Passerelle de paiement", "Payment gateway")}
                </th>
                <th scope="col" className="bg-mint rounded-t-[18px] pt-6 sm:pt-9 pb-5 sm:pb-6 px-2">
                  <span className="inline-flex items-center gap-2">
                    <Image src="/images/kusa-logo-icon.png" alt="" width={41} height={38} className="w-7 sm:w-8 h-auto" />
                    <span className="font-jura font-bold text-[16px] sm:text-[18px] text-forest">KUSA</span>
                  </span>
                </th>
                <th scope="col" className="align-bottom pb-5 sm:pb-6 px-2 font-jura font-bold text-[14px] sm:text-[18px] text-forest">
                  {tr("Moyenne du marché", "Market average")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const last = i === rows.length - 1;
                return (
                  <tr key={r.k} className="border-t border-line-2">
                    <th scope="row" className="text-left align-top font-normal py-6 sm:py-8 pr-3">
                      <span className="block font-jura font-bold text-[14px] sm:text-[16px] leading-[130%] text-forest">{r.k}</span>
                      <span className="block mt-1.5 font-jura text-[12.5px] sm:text-[14px] text-slate">{r.sub}</span>
                    </th>
                    <td className={`bg-mint text-center align-middle py-6 sm:py-8 px-2 ${last ? "rounded-b-[18px]" : ""}`}>
                      <span className="block font-roboto font-bold text-[22px] sm:text-[32px] leading-[110%] tracking-[-0.01em] text-forest">{r.kusa}</span>
                      <span className="block mt-1.5">
                        <Badge>{r.badge}</Badge>
                      </span>
                    </td>
                    <td className="text-center align-middle py-6 sm:py-8 px-2 font-roboto font-bold text-[20px] sm:text-[30px] leading-[110%] tracking-[-0.01em] text-ink-2 tabular-nums">
                      {r.market}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-5 font-jura text-[13px] sm:text-[14px] text-slate">
            {tr("Tarifs KUSA TTC, par paiement réussi. Pas d’abonnement.", "KUSA rates include tax, per successful payment. No subscription.")}
          </p>
        </div>
      </InView>
    </section>
  );
}
