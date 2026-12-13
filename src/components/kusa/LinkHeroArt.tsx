import type { Tr } from "@/lib/i18n";

/* Liens de paiement hero: two coded phones in KUSA colours. Behind, the
   merchant enters an amount and picks "Lien de paiement"; in front, the link
   screen with a payment already received; share bubbles float beside it.
   Drawn at 520 × 520 and scaled down on small screens. */

const FOREST = "#0b3e33";
const GOLD = "#DBAE40";
const MINT = "#E7F2ED";

function LinkIcon({ size = 22, color = GOLD }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function Phone({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={`absolute rounded-[40px] bg-[#101615] p-[7px] shadow-[0_30px_60px_-24px_rgba(11,62,51,0.45)] ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-[33px] bg-white">
        <div className="absolute left-1/2 top-[8px] -ml-[38px] h-[20px] w-[76px] rounded-full bg-[#101615]" />
        <div className="flex items-center justify-between px-5 pt-[11px] font-roboto font-bold text-[11px] text-[#101615]">
          <span>9:41</span>
          <span className="block h-[7px] w-[13px] rounded-[2px] border border-[#101615]" />
        </div>
        {children}
      </div>
    </div>
  );
}

function Bubble({ className, bg, children }: { className: string; bg: string; children: React.ReactNode }) {
  return (
    <span
      className={`absolute flex items-center justify-center rounded-full shadow-[0_14px_28px_-12px_rgba(11,62,51,0.5)] ${className}`}
      style={{ background: bg }}
    >
      {children}
    </span>
  );
}

export function LinkHeroArt({ tr }: { tr: Tr }) {
  return (
    <div
      role="img"
      aria-label={tr(
        "Deux téléphones : le marchand saisit 25 000 F CFA et choisit « Lien de paiement », puis copie et partage le lien ; un paiement de 30 000 F est déjà reçu",
        "Two phones: the merchant enters 25,000 F CFA and picks “Payment link”, then copies and shares the link; a 30,000 F payment has already arrived",
      )}
      className="relative h-[340px] w-[340px] xs:h-[372px] xs:w-[372px] sm:h-[468px] sm:w-[468px] lg:h-[520px] lg:w-[520px]"
    >
      <div className="absolute left-0 top-0 h-[520px] w-[520px] origin-top-left scale-[0.654] xs:scale-[0.715] sm:scale-90 lg:scale-100" aria-hidden="true">
        {/* Back phone: the merchant picks the payment method */}
        <Phone className="left-[6px] top-0 h-[404px] w-[208px]">
          <div className="px-4 pt-5">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={FOREST} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 3 5 8l5 5" />
            </svg>
            <p className="mt-5 font-jura text-[10.5px] text-[#5b6b70]">{tr("Montant à encaisser", "Amount to collect")}</p>
            <p className="font-roboto font-bold text-[19px] leading-tight" style={{ color: FOREST }}>
              25 000 <span className="text-[10px] font-medium">F CFA</span>
            </p>
          </div>
          <ul className="mt-[104px] flex flex-col gap-2.5 px-3 opacity-35">
            {["MTN MoMo", "Orange Money", tr("Carte", "Card")].map((m) => (
              <li key={m} className="flex h-[38px] items-center gap-2.5 rounded-[12px] bg-[#F3F4F1] px-2.5">
                <span className="h-6 w-6 rounded-full bg-[#d9dedb]" />
                <span className="font-jura font-bold text-[11px] text-[#3b4a50]">{m}</span>
              </li>
            ))}
          </ul>
          <div className="absolute inset-x-0 bottom-0 flex h-[54px] items-center justify-around border-t border-[#eef0ee] bg-white px-3">
            {[0, 1].map((i) => (
              <span key={i} className="h-[14px] w-[14px] rounded-[4px] bg-[#cdd5d2]" />
            ))}
            <span className="-mt-7 flex h-[44px] w-[44px] items-center justify-center rounded-full" style={{ background: FOREST }}>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
            </span>
            {[2, 3].map((i) => (
              <span key={i} className="h-[14px] w-[14px] rounded-[4px] bg-[#cdd5d2]" />
            ))}
          </div>
        </Phone>

        {/* The choice, pulled out across the back phone */}
        <div className="absolute left-0 top-[142px] flex h-[92px] w-[226px] items-center gap-3.5 rounded-full bg-white pl-3 pr-4 shadow-[0_22px_44px_-20px_rgba(11,62,51,0.5)]">
          <span className="flex h-[66px] w-[66px] flex-none items-center justify-center rounded-full" style={{ background: MINT }}>
            <span className="flex h-[50px] w-[50px] items-center justify-center rounded-full" style={{ background: FOREST }}>
              <LinkIcon size={26} />
            </span>
          </span>
          <span className="font-roboto font-bold text-[22px] leading-[1.05] tracking-[-0.01em]" style={{ color: FOREST }}>
            {tr("Lien de", "Payment")}
            <br />
            {tr("paiement", "link")}
          </span>
          <svg className="ml-auto flex-none" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#5b6b70" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </div>

        {/* Front phone: the link, ready to share */}
        <Phone className="left-[232px] top-[92px] h-[418px] w-[212px]">
          <div className="px-4 pt-6">
            <p className="font-jura font-bold text-[12px]" style={{ color: FOREST }}>
              {tr("Lien de paiement", "Payment link")}
            </p>
            <p className="mt-5 flex items-center gap-2 font-roboto font-bold text-[24px]" style={{ color: FOREST }}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: MINT }}>
                <LinkIcon size={16} color={FOREST} />
              </span>
              25 000 F
            </p>
            <span className="mt-4 flex h-[40px] items-center justify-center rounded-[10px] font-jura font-bold text-[12.5px] text-white" style={{ background: FOREST }}>
              {tr("Copier le lien", "Copy the link")}
            </span>
            <p className="mt-2 truncate text-center font-jura text-[10px] text-[#5b6b70]">pay.kusa.africa/l/7Hq2</p>
          </div>
          <div className="absolute inset-x-3 bottom-4 rounded-[16px] p-3.5" style={{ background: MINT }}>
            <p className="font-roboto font-bold text-[22px] leading-none" style={{ color: FOREST }}>
              30 000 F
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-jura text-[11.5px] text-[#3b4a50]">
              <span className="block h-[7px] w-[7px] rounded-full bg-[#1F8A5B]" />
              {tr("Paiement reçu", "Payment received")}
            </p>
            <span className="mt-3 flex h-[38px] items-center justify-center rounded-[10px] font-jura font-bold text-[12.5px] text-white" style={{ background: FOREST }}>
              {tr("Partager le lien", "Share the link")}
            </span>
          </div>
        </Phone>

        {/* Where the link goes: chat, email, anywhere */}
        <Bubble className="left-[414px] top-[196px] h-[84px] w-[84px]" bg="#1F8A5B">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5Z" />
            <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" />
          </svg>
        </Bubble>
        <Bubble className="left-[438px] top-[296px] h-[62px] w-[62px] ring-1 ring-black/[0.04]" bg="#fff">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={FOREST} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m4 7 8 6 8-6" />
          </svg>
        </Bubble>
        <Bubble className="left-[404px] top-[372px] h-[48px] w-[48px]" bg={GOLD}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={FOREST} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="2.5" />
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="18" cy="19" r="2.5" />
            <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
          </svg>
        </Bubble>
      </div>
    </div>
  );
}
