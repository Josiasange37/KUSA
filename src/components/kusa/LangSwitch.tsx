"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";
import { useLang as useSiteLang, useTr } from "@/components/kusa/LangProvider";

const LANGS: { code: Lang; short: string; label: string }[] = [
  { code: "fr", short: "FR", label: "Français" },
  { code: "en", short: "EN", label: "English" },
];

/* The server renders in the language of the cookie: write it, then refresh so
   every server component re-renders in the new language. The choice shows at
   once (optimistic) while the refresh runs. */
function useLang() {
  const siteLang = useSiteLang();
  const router = useRouter();
  const [pending, setPending] = useState<Lang | null>(null);
  const [, startTransition] = useTransition();
  useEffect(() => setPending(null), [siteLang]);
  const setLang = (next: Lang) => {
    if (next === siteLang) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    setPending(next);
    startTransition(() => router.refresh());
  };
  return [pending ?? siteLang, setLang] as const;
}

export function Flag({ code, size = 20 }: { code: Lang; size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <span
      className="flex-none rounded-full overflow-hidden"
      style={{ width: size, height: size, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.08)" }}
      aria-hidden="true"
    >
      {code === "fr" ? (
        <svg viewBox="0 0 3 2" width={size} height={size} preserveAspectRatio="xMidYMid slice">
          <path fill="#0055A4" d="M0 0h1v2H0z" />
          <path fill="#fff" d="M1 0h1v2H1z" />
          <path fill="#EF4135" d="M2 0h1v2H2z" />
        </svg>
      ) : (
        <svg viewBox="0 0 60 30" width={size} height={size} preserveAspectRatio="xMidYMid slice">
          <clipPath id={`${id}s`}>
            <path d="M0 0v30h60V0z" />
          </clipPath>
          <clipPath id={`${id}t`}>
            <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
          </clipPath>
          <g clipPath={`url(#${id}s)`}>
            <path d="M0 0v30h60V0z" fill="#012169" />
            <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
            <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="4" />
            <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
            <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
          </g>
        </svg>
      )}
    </span>
  );
}

/* Desktop: flag + code + chevron, opening a small menu in the bar's green */
export function LangSwitch() {
  const [lang, setLang] = useLang();
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = LANGS.find((l) => l.code === lang) ?? LANGS[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus();
  };

  const openWithKeys = () => {
    setOpen(true);
    const i = LANGS.findIndex((l) => l.code === lang);
    // The menu is in the DOM already (only inert), so focus once inert lifts
    requestAnimationFrame(() => itemRefs.current[i]?.focus({ preventScroll: true }));
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      items[(at + step + items.length) % items.length]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="menu-lang"
        aria-label={`${tr("Langue :", "Language:")} ${current.label}`}
        onClick={(e) => {
          // Keyboard "click" (Enter/Space) moves focus into the menu; mouse does not
          if (!open && e.detail === 0) openWithKeys();
          else setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openWithKeys();
          } else if (e.key === "Escape" && open) {
            setOpen(false);
          }
        }}
        className={`inline-flex items-center gap-2 h-[44px] pl-3 pr-3.5 rounded-[10px] font-jura font-bold text-[14px] transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
          open
            ? "bg-[#0b3e33] text-[#f6f4ee]"
            : "bg-forest/[0.05] text-forest hover:bg-forest/[0.09]"
        }`}
      >
        <Flag code={current.code} />
        {current.short}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          className="transition-transform duration-200"
          style={{ transform: open ? "rotate(180deg)" : "none" }}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div id="menu-lang" data-open={open} inert={!open} className="mega mega-tr absolute right-0 top-full pt-2 w-[196px]">
        <div role="menu" aria-label={tr("Langue", "Language")} onKeyDown={onMenuKey} className="mega-panel rounded-[16px] p-1.5 flex flex-col gap-1">
          {LANGS.map((l, i) => {
            const checked = l.code === lang;
            return (
              <button
                key={l.code}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                lang={l.code}
                onClick={() => {
                  setLang(l.code);
                  close();
                }}
                style={{ "--i": i } as React.CSSProperties}
                className={`mega-item flex items-center gap-3 h-11 px-2.5 rounded-[10px] text-left outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  checked ? "is-current" : ""
                }`}
              >
                <Flag code={l.code} size={22} />
                <span className="flex-1 font-roboto font-bold text-[15px] text-[#f6f4ee]">{l.label}</span>
                {checked && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="text-gold">
                    <path d="M3.5 8.5 6.5 11.5 12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* Mobile drawer: a two-way segmented choice */
export function LangSegment() {
  const [lang, setLang] = useLang();
  const tr = useTr();
  return (
    <div role="radiogroup" aria-label={tr("Langue", "Language")} className="flex items-center gap-1 p-1 rounded-[12px] bg-surface-2">
      {LANGS.map((l) => {
        const checked = l.code === lang;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={checked}
            lang={l.code}
            aria-label={l.label}
            onClick={() => setLang(l.code)}
            className={`inline-flex items-center gap-2 h-10 px-3 rounded-[9px] font-jura font-bold text-[14px] transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
              checked ? "bg-[#0b3e33] text-[#f6f4ee]" : "text-forest"
            }`}
          >
            <Flag code={l.code} />
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
