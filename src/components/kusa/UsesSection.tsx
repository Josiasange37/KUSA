import Image from "next/image";
import type { Tr } from "@/lib/i18n";
import { InView } from "@/components/kusa/InView";
import { MotifCluster } from "@/components/kusa/Motif";

/* Solution pages: the band sentence and its use cases, beside a drawing of
   the sentence itself on a deep-forest panel (OnlineUses: three methods into
   one status; LinksUses: the payment link arriving in a chat). */

type Use = { t: string; d: string };

function Bullet() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className="flex-none mt-[6px]" aria-hidden="true">
      <polygon points="0,0 0,12 12,12" fill="#DBAE40" />
    </svg>
  );
}

function Check({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="flex-none" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#1F8A5B" />
      <path d="m4.8 8.2 2.1 2 4.3-4.4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UsesSection({ line, uses, label, children }: { line: string; uses: Use[]; label: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="usages-h" className="bg-surface py-16 sm:py-20 lg:py-[96px]">
      <InView className="mx-auto max-w-[1200px] px-4 sm:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        <figure
          className="rise api-band relative overflow-hidden rounded-[22px] min-h-[340px] sm:min-h-[440px] flex items-center justify-center px-5 py-10 sm:p-10"
          aria-label={label}
        >
          <MotifCluster tone="light" steps={6} corner="tl" seed={3} className="absolute top-0 left-0 w-[70px] sm:w-[120px]" />
          <MotifCluster tone="light" steps={4} corner="br" seed={7} className="absolute bottom-0 right-0 w-[52px] sm:w-[84px]" />
          {children}
        </figure>

        <div className="flex flex-col gap-7">
          <h2 id="usages-h" className="rise font-junge text-[28px] sm:text-[36px] lg:text-[40px] leading-[115%] tracking-[-0.015em] text-forest" style={{ "--d": "90ms" } as React.CSSProperties}>
            {line}
          </h2>
          <ul className="flex flex-col gap-6">
            {uses.map((u, i) => (
              <li key={u.t} className="rise flex items-start gap-3.5" style={{ "--d": `${180 + i * 80}ms` } as React.CSSProperties}>
                <Bullet />
                <span className="flex flex-col gap-1">
                  <h3 className="font-roboto font-bold text-[17px] sm:text-[18px] leading-[135%] text-forest">{u.t}</h3>
                  <p className="font-jura text-[15px] sm:text-[16px] leading-[155%] text-ink-2">{u.d}</p>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </InView>
    </section>
  );
}

/* ---------- Paiement en ligne: three methods, one status ---------- */

const SOURCES = [
  { src: "/images/partner-orange.png", name: "Orange Money", w: 36, h: 36 },
  { src: "/images/partner-mtn.png", name: "MTN MoMo", w: 61, h: 36 },
  { src: "/images/partner-visa.png", name: "Carte", nameEn: "Card", w: 69, h: 30 },
];

export function OnlineUses({ tr, line, uses }: { tr: Tr; line: string; uses: Use[] }) {
  return (
    <UsesSection
      line={line}
      uses={uses}
      label={tr(
        "Orange Money, MTN MoMo et la carte aboutissent au même statut KUSA : paiement réussi",
        "Orange Money, MTN MoMo and card all end in the same KUSA status: payment succeeded",
      )}
    >
      <div className="relative w-full max-w-[470px] grid grid-cols-[auto_minmax(32px,1fr)_auto] items-center" aria-hidden="true">
        <ul className="flex flex-col gap-4">
          {SOURCES.map((s) => (
            <li key={s.name} className="h-12 flex items-center gap-2.5 rounded-full bg-white pl-2.5 pr-2.5 sm:pr-4 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.5)]">
              <span className="w-9 h-7 flex items-center justify-center">
                <Image src={s.src} alt="" width={s.w} height={s.h} className="max-h-7 w-auto" />
              </span>
              <span className="hidden sm:inline font-jura font-bold text-[14px] text-forest whitespace-nowrap">{s.nameEn ? tr(s.name, s.nameEn) : s.name}</span>
            </li>
          ))}
        </ul>

        {/* 3 chips × 48px + 2 gaps × 16px = 176px tall */}
        <svg viewBox="0 0 100 176" preserveAspectRatio="none" className="w-full h-[176px] overflow-visible">
          {[24, 88, 152].map((y) => (
            <path
              key={y}
              d={`M0 ${y} C 55 ${y}, 45 88, 100 88`}
              fill="none"
              stroke="#DBAE40"
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
              className="flow-line"
            />
          ))}
        </svg>

        <div className="w-[150px] sm:w-[168px] rounded-[16px] bg-white p-3.5 sm:p-4 flex flex-col gap-2 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.55)]">
          <span className="flex items-center gap-2">
            <Check />
            <span className="font-jura font-bold text-[14px] sm:text-[15px] text-forest">{tr("Réussi", "Succeeded")}</span>
          </span>
          <span className="font-roboto font-bold text-[18px] sm:text-[21px] leading-none text-forest tabular-nums">15 000 XAF</span>
          <code className="font-mono text-[10px] sm:text-[11.5px] text-slate truncate">payment.succeeded</code>
        </div>
      </div>
    </UsesSection>
  );
}

/* ---------- Liens de paiement: the link arrives in a chat ---------- */

export function LinksUses({ tr, line, uses }: { tr: Tr; line: string; uses: Use[] }) {
  return (
    <UsesSection
      line={line}
      uses={uses}
      label={tr(
        "Une conversation : le marchand envoie un lien de paiement de 25 000 F CFA, le client paie et le paiement est reçu une minute plus tard",
        "A conversation: the merchant sends a 25,000 F CFA payment link, the customer pays and the payment arrives a minute later",
      )}
    >
      <div className="relative w-full max-w-[400px] flex flex-col gap-3" aria-hidden="true">
        {/* Merchant's message with the link preview */}
        <div className="self-end w-[90%] rounded-[18px] rounded-br-[6px] bg-[#E7F2ED] p-2.5 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.6)]">
          <p className="px-1.5 pt-0.5 pb-2 font-jura text-[13.5px] sm:text-[14.5px] leading-[145%] text-forest">
            {tr("Bonjour Awa, voici le lien pour l’acompte de votre chambre :", "Hello Awa, here is the link for your room deposit:")}
          </p>
          <div className="rounded-[12px] bg-white p-3 flex items-center gap-3">
            <span className="flex-none w-10 h-10 rounded-[10px] bg-[#0b3e33] flex items-center justify-center">
              <Image src="/images/kusa-logo-icon.png" alt="" width={41} height={38} className="w-6 h-auto" />
            </span>
            <span className="min-w-0 flex flex-col">
              <span className="font-jura font-bold text-[13px] sm:text-[14px] text-[#0b3e33] truncate">{tr("Acompte · Hôtel Akwa", "Deposit · Hôtel Akwa")}</span>
              <span className="font-roboto font-bold text-[16px] sm:text-[18px] leading-tight text-[#0b3e33] tabular-nums">25 000 F CFA</span>
              <span className="font-jura text-[12px] text-[#1F8A5B] truncate">pay.kusa.africa/l/7Hq2</span>
            </span>
          </div>
          <span className="block text-right px-1 pt-1.5 font-jura text-[11px] text-[#5b6b70]">09:41</span>
        </div>

        {/* Customer's reply */}
        <div className="self-start rounded-[18px] rounded-bl-[6px] bg-white px-3.5 py-2.5 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.6)]">
          <p className="font-jura text-[13.5px] sm:text-[14.5px] text-[#0b3e33]">{tr("C’est payé, merci !", "Paid, thank you!")}</p>
          <span className="block text-right pt-0.5 font-jura text-[11px] text-[#5b6b70]">09:42</span>
        </div>

        {/* KUSA confirms */}
        <div className="self-center mt-2 inline-flex items-center gap-2.5 rounded-full bg-[#DBAE40] pl-2 pr-4 py-2 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)]">
          <Check size={20} />
          <span className="font-jura font-bold text-[13px] sm:text-[14px] text-[#0b3e33] whitespace-nowrap">
            {tr("Paiement reçu · 25 000 F CFA", "Payment received · 25,000 F CFA")}
          </span>
        </div>
      </div>
    </UsesSection>
  );
}
