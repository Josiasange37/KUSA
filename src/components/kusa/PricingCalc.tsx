"use client";

import { useId, useState } from "react";
import { useLang, useTr } from "@/components/kusa/LangProvider";

/* Home pricing: type or slide an amount, read what you keep. Rates are the
   published ones (1 % in store, 1,5 % online and by link, TTC). */

const MIN = 1000;
const MAX = 1000000;
const PRESETS = [10000, 50000, 250000];

export function PricingCalc() {
  const tr = useTr();
  const lang = useLang();
  const id = useId();
  const [amount, setAmount] = useState(50000);
  const fmt = (n: number) => new Intl.NumberFormat(lang === "en" ? "en-US" : "fr-FR").format(n);

  const rows = [
    { label: tr("En boutique", "In store"), rate: 0.01, pct: "1 %", strong: true },
    { label: tr("En ligne et par lien", "Online and by link"), rate: 0.015, pct: "1,5 %", strong: false },
  ];

  const onText = (v: string) => {
    const n = Number(v.replace(/\D/g, "").slice(0, 9));
    setAmount(Math.min(n, 100000000));
  };
  const sliderValue = Math.min(Math.max(amount, MIN), MAX);
  const fill = ((sliderValue - MIN) / (MAX - MIN)) * 100;

  return (
    <div className="relative rounded-[26px] bg-surface p-5 sm:p-8 shadow-[0_1px_2px_rgba(11,62,51,0.05),0_30px_70px_-34px_rgba(11,62,51,0.35)] ring-1 ring-black/[0.04]">
      <label htmlFor={`${id}-amount`} className="font-jura font-bold text-[14px] sm:text-[15px] text-ink-2">
        {tr("Si votre client paie", "If your customer pays")}
      </label>
      <div className="mt-2 flex items-baseline gap-2.5 border-b-2 border-forest/15 focus-within:border-gold transition-colors duration-200 pb-2">
        <input
          id={`${id}-amount`}
          inputMode="numeric"
          autoComplete="off"
          value={amount ? fmt(amount) : ""}
          onChange={(e) => onText(e.target.value)}
          className="calc-amount min-w-0 flex-1 bg-transparent outline-none font-roboto font-bold text-[40px] sm:text-[54px] leading-none tracking-[-0.03em] text-forest tabular-nums"
        />
        <span className="font-jura font-bold text-[16px] sm:text-[18px] text-slate">F CFA</span>
      </div>

      <input
        type="range"
        min={MIN}
        max={MAX}
        step={500}
        value={sliderValue}
        onChange={(e) => setAmount(Number(e.target.value))}
        aria-label={tr("Montant du paiement", "Payment amount")}
        aria-valuetext={`${fmt(sliderValue)} F CFA`}
        className="calc-range mt-5 w-full"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setAmount(p)}
            aria-pressed={amount === p}
            className={`h-9 px-3.5 rounded-full font-jura font-bold text-[13px] tabular-nums transition-[background-color,color] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
              amount === p ? "bg-forest text-cream" : "bg-cream text-forest hover:bg-mint"
            }`}
          >
            {fmt(p)} F
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3" aria-live="polite">
        {rows.map((r) => {
          const fee = Math.round(amount * r.rate);
          return (
            <div key={r.pct} className={`rounded-[18px] p-4 sm:p-5 flex flex-col gap-3 ${r.strong ? "bg-mint" : "bg-cream"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-jura font-bold text-[13.5px] text-forest">{r.label}</span>
                <span className="inline-flex items-center h-6 px-2 rounded-full bg-surface font-roboto font-bold text-[12px] text-forest">{r.pct}</span>
              </div>
              <div>
                <p className="font-jura text-[12.5px] text-slate">{tr("Vous recevez", "You receive")}</p>
                <p className="font-roboto font-bold text-[26px] sm:text-[28px] leading-tight tracking-[-0.02em] text-forest tabular-nums break-all">
                  {fmt(amount - fee)} <span className="text-[14px] font-medium tracking-normal">F</span>
                </p>
              </div>
              <p className="font-jura text-[12.5px] text-slate tabular-nums">
                {tr("Commission", "Fee")} : {fmt(fee)} F
              </p>
            </div>
          );
        })}
      </div>

      <p className="mt-4 font-jura text-[12.5px] leading-[150%] text-slate">
        {tr(
          "TTC, prélevé seulement sur les paiements réussis. Virement bancaire : 1 000 F fixes.",
          "Tax included, charged only on successful payments. Bank transfer: 1,000 F flat.",
        )}
      </p>
    </div>
  );
}
