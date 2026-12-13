import Image from "next/image";
import type { Tr } from "@/lib/i18n";
import { InView } from "@/components/kusa/InView";

/* Paiement en boutique: what KUSA does at the till beyond taking the payment.
   Four feature tiles on the left, the counter scene on a mint panel on the
   right (the cut-out is cropped by the panel's bottom and right edges). */

const ICONS = {
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M16 14.5h2" />
    </>
  ),
  live: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />,
  tills: (
    <>
      <rect x="3" y="4" width="8" height="7" rx="1.5" />
      <rect x="13" y="4" width="8" height="7" rx="1.5" />
      <path d="M7 11v3.5h10V11M12 14.5V20M8.5 20h7" />
    </>
  ),
  ledger: (
    <>
      <path d="M6 3h9l4 4v14H6V3Z" />
      <path d="M14.5 3v4.5H19M9.5 12h6M9.5 15.5h6M9.5 19h3" />
    </>
  ),
};

export function BoutiqueMore({ tr }: { tr: Tr }) {
  const tiles: { icon: keyof typeof ICONS; t: string; d: string }[] = [
    {
      icon: "wallet",
      t: tr("Tous les paiements mobiles", "Every mobile payment"),
      d: tr(
        "Orange Money et MTN MoMo au même comptoir, par QR code ou demande sur le téléphone.",
        "Orange Money and MTN MoMo at the same counter, by QR code or a request on the phone.",
      ),
    },
    {
      icon: "live",
      t: tr("Statut en direct", "Live status"),
      d: tr(
        "La caisse voit le paiement passer : vous savez aussitôt si c’est payé.",
        "The till sees the payment go through: you know at once that it’s paid.",
      ),
    },
    {
      icon: "tills",
      t: tr("Plusieurs caisses, un compte", "Several tills, one account"),
      d: tr(
        "Chaque paiement est rattaché à sa caisse, tout arrive sur le même compte.",
        "Each payment is tied to its till, and everything lands in one account.",
      ),
    },
    {
      icon: "ledger",
      t: tr("Le soir, tout est là", "Everything there at night"),
      d: tr(
        "Un seul historique pour tous les moyens de paiement, prêt pour la comptabilité.",
        "One history for every payment method, ready for the accounts.",
      ),
    },
  ];

  return (
    <section aria-labelledby="boutique-plus-h" className="bg-surface py-16 sm:py-20 lg:py-[96px]">
      <InView className="mx-auto max-w-[1200px] px-4 sm:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] gap-10 lg:gap-16 items-center">
        <div className="flex flex-col gap-5">
          <h2 id="boutique-plus-h" className="rise font-junge text-[30px] sm:text-[40px] lg:text-[44px] leading-[112%] tracking-[-0.02em] text-forest">
            {tr("Bien plus qu’un QR code", "Much more than a QR code")}
          </h2>
          <p className="rise font-jura font-semibold text-[16px] sm:text-[17px] leading-[155%] text-ink-2 max-w-[540px]" style={{ "--d": "90ms" } as React.CSSProperties}>
            {tr(
              "KUSA ne sert pas qu’à encaisser : c’est le suivi de votre caisse, du premier client du matin au bilan du soir.",
              "KUSA does more than take payments: it keeps track of your till, from the first customer in the morning to the evening total.",
            )}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-3">
            {tiles.map((tile, i) => (
              <li
                key={tile.icon}
                className="rise flex flex-col gap-3 rounded-[16px] bg-cream p-5"
                style={{ "--d": `${180 + i * 70}ms` } as React.CSSProperties}
              >
                <span className="w-11 h-11 rounded-[12px] bg-mint text-forest flex items-center justify-center" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {ICONS[tile.icon]}
                  </svg>
                </span>
                <h3 className="font-jura font-bold text-[17px] leading-[125%] text-forest">{tile.t}</h3>
                <p className="font-jura text-[15px] leading-[150%] text-ink-2">{tile.d}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rise relative w-full h-[380px] sm:h-[480px] lg:h-[600px] overflow-hidden rounded-[22px] bg-mint" style={{ "--d": "160ms" } as React.CSSProperties}>
          <Image
            src="/images/solution-boutique-counter.webp"
            alt={tr(
              "Un client règle son repas avec son téléphone au comptoir d’un restaurant ; le paiement est validé à l’écran",
              "A customer pays for his meal with his phone at a restaurant counter; the screen shows the payment confirmed",
            )}
            width={1386}
            height={1128}
            sizes="(max-width: 1024px) 120vw, 640px"
            quality={88}
            className="absolute bottom-0 right-0 w-[128%] sm:w-[118%] lg:w-[128%] max-w-none h-auto select-none"
          />
        </div>
      </InView>
    </section>
  );
}
