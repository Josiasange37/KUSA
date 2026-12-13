"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLang, useTr } from "@/components/kusa/LangProvider";
import { MotifCluster } from "@/components/kusa/Motif";

/* Home « Des boutiques aux plateformes, un même flux ».
   Pick a business on the left; the right shows the KUSA receipt it gets.
   The receipt never changes shape from one sector to the next: that is the
   "same flow". Sample merchants and amounts, computed at the published rates.
   Scroll-driven: the block pins below the navbar and the sectors advance as
   the page scrolls; picking a sector scrolls to its stretch. Without script
   it stays a plain, clickable block. */

type Sector = { key: string; name: string; text: string; uses: string };

type Sample = {
  merchant: [string, string];
  ref: string;
  amount: number;
  method: "orange" | "mtn" | "visa";
  channel: [string, string];
  inStore: boolean;
  time: string;
};

const SAMPLES: Record<string, Sample> = {
  supermarches: { merchant: ["Supermarché du Centre · Caisse 3", "Supermarché du Centre · Till 3"], ref: "CAI3-0912", amount: 18450, method: "mtn", channel: ["QR code en caisse", "QR code at the till"], inStore: true, time: "09:12" },
  boutiques: { merchant: ["Boutique Ndolo · Commande WhatsApp", "Boutique Ndolo · WhatsApp order"], ref: "LNK-7H2Q", amount: 12000, method: "orange", channel: ["Lien de paiement", "Payment link"], inStore: false, time: "11:05" },
  bars: { merchant: ["Le Wouri · Table 7", "Le Wouri · Table 7"], ref: "TAB7-2231", amount: 9500, method: "orange", channel: ["QR code à table", "QR code at the table"], inStore: true, time: "22:31" },
  hotels: { merchant: ["Hôtel Akwa · Acompte ch. 204", "Hôtel Akwa · Deposit room 204"], ref: "LNK-204A", amount: 25000, method: "mtn", channel: ["Lien de paiement", "Payment link"], inStore: false, time: "16:48" },
  startups: { merchant: ["Studio Kribi · Abonnement Pro", "Studio Kribi · Pro plan"], ref: "pay_8fK21", amount: 5000, method: "visa", channel: ["API · webhook signé", "API · signed webhook"], inStore: false, time: "08:00" },
  ecommerce: { merchant: ["Mode Bonapriso · Commande 4821", "Mode Bonapriso · Order 4821"], ref: "ORD-4821", amount: 32500, method: "mtn", channel: ["Paiement en ligne", "Online checkout"], inStore: false, time: "19:27" },
};

const METHODS = {
  orange: { src: "/images/partner-orange.png", label: "Orange Money", w: 36, h: 36 },
  mtn: { src: "/images/partner-mtn.png", label: "MTN MoMo", w: 61, h: 36 },
  visa: { src: "/images/partner-visa.png", label: "Visa", w: 69, h: 30 },
};

export function SectorFlow({ sectors }: { sectors: Sector[] }) {
  const tr = useTr();
  const lang = useLang();
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [trackH, setTrackH] = useState<number | null>(null);
  const n = sectors.length;

  // Track height: the pinned block plus half a screen of scroll per sector.
  useEffect(() => {
    const measure = () => {
      const h = pinned.current?.offsetHeight ?? 0;
      setTrackH(h + n * Math.max(300, window.innerHeight * 0.5));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (pinned.current) ro.observe(pinned.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [n]);

  // Scroll position -> active sector and progress (written as a CSS variable, no re-render).
  useEffect(() => {
    if (trackH === null) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const t = track.current;
      const pin = pinned.current;
      if (!t || !pin) return;
      const rect = t.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const span = rect.height - pin.offsetHeight;
      const progress = span > 0 ? Math.min(1, Math.max(0, (top - rect.top) / span)) : 0;
      pin.style.setProperty("--p", String(progress));
      const idx = Math.min(n - 1, Math.floor(progress * n));
      setActive((cur) => (cur === idx ? cur : idx));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [trackH, n]);

  // Phones: keep the active chip in view inside its own row (never scrolls the page).
  useEffect(() => {
    const r = row.current;
    const chip = tabs.current[active];
    if (!r || !chip || r.scrollWidth <= r.clientWidth) return;
    r.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  // Picking a sector scrolls the page to the middle of its stretch.
  const goTo = useCallback(
    (i: number) => {
      const t = track.current;
      const pin = pinned.current;
      if (!t || !pin || trackH === null) {
        setActive(i);
        return;
      }
      const rect = t.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const span = rect.height - pin.offsetHeight;
      const y = window.scrollY + rect.top - top + ((i + 0.5) / n) * span;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
      setActive(i);
    },
    [n, trackH]
  );
  const fmt = (n: number) => new Intl.NumberFormat(lang === "en" ? "en-US" : "fr-FR").format(n);
  const pick = (lang === "en" ? 1 : 0) as 0 | 1;

  const s = sectors[active];
  const sample = SAMPLES[s.key] ?? SAMPLES.boutiques;
  const rate = sample.inStore ? 0.01 : 0.015;
  const fee = Math.round(sample.amount * rate);
  const method = METHODS[sample.method];

  function onKey(e: React.KeyboardEvent, i: number) {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in keys) next = (i + keys[e.key] + sectors.length) % sectors.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = sectors.length - 1;
    if (next === null) return;
    e.preventDefault();
    goTo(next);
    tabs.current[next]?.focus({ preventScroll: true });
  }

  return (
    <div ref={track} className="relative" style={trackH === null ? undefined : { height: trackH }}>
    <div ref={pinned} className="sticky top-[76px] lg:top-[96px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] gap-6 lg:gap-16 items-stretch">
      {/* Sector names: chips on phones, a typographic index on desktop */}
      <div
        ref={row}
        role="tablist"
        aria-label={tr("Secteurs d’activité", "Business sectors")}
        aria-orientation="vertical"
        className="rise flex lg:flex-col gap-2 lg:gap-0 overflow-x-auto lg:overflow-visible -mx-4 px-4 scroll-px-4 lg:mx-0 lg:px-0 pb-1 lg:pb-0 snap-x lg:self-center"
        style={{ "--d": "120ms" } as React.CSSProperties}
      >
        {sectors.map((sec, i) => {
          const on = i === active;
          return (
            <button
              key={sec.key}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`sector-tab-${sec.key}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls="sector-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => goTo(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`sector-tab group snap-start shrink-0 flex items-center gap-3 text-left outline-none rounded-full lg:rounded-none h-11 lg:h-auto px-4 lg:px-0 lg:py-[11px] font-jura lg:font-junge font-bold lg:font-normal text-[15px] lg:text-[clamp(28px,2.6vw,38px)] leading-none lg:leading-[1.1] tracking-[-0.01em] transition-[color,background-color] duration-200 focus-visible:ring-2 focus-visible:ring-gold ${
                on
                  ? "bg-forest text-cream lg:bg-transparent lg:text-forest"
                  : "bg-surface text-forest/70 lg:bg-transparent lg:text-forest/30 hover:text-forest lg:hover:text-forest/70"
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 12 12"
                aria-hidden="true"
                className={`hidden lg:block flex-none transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${on ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"}`}
              >
                <polygon points="0,0 0,12 12,12" fill="#DBAE40" />
              </svg>
              <span className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${on ? "lg:translate-x-0" : "lg:-translate-x-[26px]"}`}>{sec.name}</span>
            </button>
          );
        })}
      </div>

      {/* The receipt for the selected business */}
      <div
        id="sector-panel"
        role="tabpanel"
        aria-labelledby={`sector-tab-${s.key}`}
        className="rise api-band relative overflow-hidden rounded-[26px] p-5 sm:p-8 lg:p-10 flex flex-col gap-6 sm:gap-8 min-h-[520px]"
        style={{ "--d": "200ms" } as React.CSSProperties}
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#DBAE40]"
          style={{ transform: "scaleX(var(--p, 0))" }}
        />
        <MotifCluster tone="light" steps={7} corner="tr" seed={4} className="absolute top-0 right-0 w-[80px] sm:w-[140px]" />
        <MotifCluster tone="light" steps={4} corner="bl" seed={8} className="absolute bottom-0 left-0 w-[56px] sm:w-[84px]" />

        <div key={`t-${s.key}`} className="sector-swap relative flex flex-col gap-4 max-w-[400px]">
          <p className="font-jura font-bold text-[17px] sm:text-[19px] leading-[150%] text-[#F0F2F2]">{s.text}</p>
          <ul className="flex flex-wrap gap-2">
            {s.uses.split(" · ").map((u) => (
              <li key={u} className="inline-flex items-center h-8 px-3.5 rounded-full border border-[#DBAE40]/50 font-jura font-bold text-[13px] text-[#DBAE40]">
                {u.charAt(0).toUpperCase() + u.slice(1)}
              </li>
            ))}
          </ul>
        </div>

        <figure
          key={`r-${s.key}`}
          className="sector-swap relative mt-auto w-full max-w-[400px] self-center lg:self-end rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.7)]"
          style={{ "--d": "70ms" } as React.CSSProperties}
          aria-label={tr("Exemple de reçu KUSA", "Sample KUSA receipt")}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="flex-none w-9 h-9 rounded-[10px] bg-[#0b3e33] flex items-center justify-center">
                <Image src="/images/kusa-logo-icon.png" alt="" width={41} height={38} className="w-5 h-auto" />
              </span>
              <span className="min-w-0 flex flex-col">
                <span className="font-jura font-bold text-[14px] leading-[1.25] text-[#0b3e33]">{sample.merchant[pick].split(" · ")[0]}</span>
                <span className="font-jura text-[12.5px] text-[#5b6b70] truncate">{sample.merchant[pick].split(" · ")[1]}</span>
              </span>
            </span>
            <span className="flex-none inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#E7F2ED] font-jura font-bold text-[12px] text-[#1F8A5B]">
              <span className="block w-1.5 h-1.5 rounded-full bg-[#1F8A5B]" aria-hidden="true" />
              {tr("Réussi", "Succeeded")}
            </span>
          </div>

          <p className="mt-5 font-roboto font-bold text-[38px] sm:text-[44px] leading-none tracking-[-0.02em] text-[#0b3e33] tabular-nums">
            {fmt(sample.amount)} <span className="text-[16px] sm:text-[18px] font-medium tracking-normal">F CFA</span>
          </p>

          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 font-jura text-[13.5px]">
            <dt className="text-[#5b6b70]">{tr("Moyen", "Method")}</dt>
            <dd className="flex items-center justify-end gap-2 font-bold text-[#0b3e33]">
              <Image src={method.src} alt="" width={method.w} height={method.h} className="h-4 w-auto" />
              {method.label}
            </dd>
            <dt className="text-[#5b6b70]">{tr("Canal", "Channel")}</dt>
            <dd className="text-right font-bold text-[#0b3e33]">{sample.channel[pick]}</dd>
            <dt className="text-[#5b6b70]">{tr("Référence", "Reference")}</dt>
            <dd className="text-right font-bold text-[#0b3e33] tabular-nums">
              {sample.ref} · {sample.time}
            </dd>
            <dt className="text-[#5b6b70]">
              {tr("Commission", "Fee")} ({sample.inStore ? "1 %" : "1,5 %"})
            </dt>
            <dd className="text-right font-bold text-[#0b3e33] tabular-nums">− {fmt(fee)} F</dd>
          </dl>

          <div className="mt-4 pt-4 flex items-baseline justify-between gap-3 border-t border-dashed border-[#d9dedb]">
            <span className="font-jura font-bold text-[14px] text-[#0b3e33]">{tr("Vous recevez", "You receive")}</span>
            <span className="font-roboto font-bold text-[22px] sm:text-[24px] text-[#0b3e33] tabular-nums">{fmt(sample.amount - fee)} F</span>
          </div>
        </figure>
      </div>
    </div>
    </div>
  );
}
