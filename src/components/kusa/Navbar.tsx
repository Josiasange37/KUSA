"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { solutionsFor } from "@/lib/content-i18n";
import { useLang, useTr } from "@/components/kusa/LangProvider";
import { MENU_ORDER, SOLUTION_ICONS } from "@/lib/solution-meta";
import { ThemeToggle } from "@/components/kusa/theme";
import { LangSwitch, LangSegment } from "@/components/kusa/LangSwitch";

const LINKS = [
  { href: "/tarifs", fr: "Tarifs", en: "Pricing" },
  { href: "/developpeurs", fr: "Développeurs", en: "Developers" },
  { href: "/a-propos", fr: "À propos", en: "About" },
];


function Chevron({ open }: { open: boolean }) {
  return (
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
  );
}

export function Navbar({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const lang = useLang();
  const tr = useTr();
  const [scrolled, setScrolled] = useState(false);
  const [solOpen, setSolOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mSolOpen, setMSolOpen] = useState(false);
  const solRef = useRef<HTMLDivElement>(null);
  const solBtnRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number | null>(null);
  const hoverOpenedAt = useRef(0);

  // Hover intent (mouse only): open at once, close after a short grace period
  // so the pointer can travel from the trigger down into the panel.
  const clearHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };
  const onSolEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearHover();
    setSolOpen((o) => {
      if (!o) hoverOpenedAt.current = Date.now();
      return true;
    });
  };
  const onSolLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearHover();
    hoverTimer.current = window.setTimeout(() => setSolOpen(false), 160);
  };
  // A click right after hover opened the panel must not slam it shut.
  const onSolClick = () => {
    if (solOpen && Date.now() - hoverOpenedAt.current < 400) return;
    setSolOpen((o) => !o);
  };
  useEffect(() => clearHover, []);

  // Hide on scroll down, reveal on scroll up. Never while a menu is open
  // or while keyboard focus is inside the bar.
  const [hidden, setHidden] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuOpenRef = useRef(false);
  menuOpenRef.current = solOpen || mobileOpen;
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      const dy = y - lastY;
      setScrolled(y > 10);
      if (Math.abs(dy) < 6) return;
      const focusInside = headerRef.current?.contains(document.activeElement) ?? false;
      setHidden(dy > 0 && y > 120 && !menuOpenRef.current && !focusInside);
      lastY = y;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (solOpen || mobileOpen) setHidden(false);
  }, [solOpen, mobileOpen]);

  useEffect(() => {
    setSolOpen(false);
    setMobileOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!mobileOpen) setMSolOpen(false);
  }, [mobileOpen]);

  useEffect(() => {
    if (!solOpen) return;
    const onDown = (e: MouseEvent) => {
      if (solRef.current && !solRef.current.contains(e.target as Node)) setSolOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSolOpen(false);
      if (solRef.current?.contains(document.activeElement)) solBtnRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [solOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    if (!mobileOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const solutions = MENU_ORDER.map((slug) => solutionsFor(lang).find((s) => s.slug === slug)).filter(
    (s): s is ReturnType<typeof solutionsFor>[number] => Boolean(s)
  );
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const solActive = pathname.startsWith("/solutions");

  const linkCls =
    "font-jura text-[15px] font-semibold whitespace-nowrap inline-flex items-center h-10 px-4 rounded-full transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-forest focus-visible:bg-surface-2";

  return (
    <>
      <header
        ref={headerRef}
        onFocusCapture={() => setHidden(false)}
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,translate,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          scrolled ? "bg-surface/95 backdrop-blur-md shadow-xs" : "bg-cream/95 backdrop-blur-sm"
        } ${hidden ? "-translate-y-full" : "translate-y-0"}`}
        style={{
          height: "calc(var(--nav-h) + env(safe-area-inset-top))",
          paddingTop: "env(safe-area-inset-top)",
          borderBottom: "1px solid var(--color-line)",
        }}
      >
        <div className="h-full w-full flex items-center px-4 sm:px-8">
          {/* Brand: K icon + kusa wordmark */}
          <Link href="/" className="flex items-center gap-2.5 flex-none group" aria-label={tr("KUSA, accueil", "KUSA, home")}>
            <Image
              src="/images/kusa-logo-icon.png"
              alt=""
              width={41}
              height={38}
              priority
              className="object-contain"
              style={{ width: 41, height: 38 }}
            />
            <span className="font-jura font-bold text-[24px] leading-none tracking-[-0.04em] text-forest">kusa</span>
          </Link>

          {/* Desktop links, left-aligned next to the brand */}
          <nav aria-label={tr("Navigation principale", "Main navigation")} className="hidden lg:flex items-center gap-1 ml-8 xl:ml-10">
            {/* Not positioned on purpose: the panel anchors to the fixed header
                and spans its full width, like Jeton's menu. */}
            <div
              ref={solRef}
              onPointerEnter={onSolEnter}
              onPointerLeave={onSolLeave}
              onBlur={(e) => {
                if (!solRef.current?.contains(e.relatedTarget as Node | null)) setSolOpen(false);
              }}
            >
              <button
                ref={solBtnRef}
                type="button"
                className={`${linkCls} relative gap-1.5 after:absolute after:inset-x-0 after:top-full after:h-5 ${
                  solOpen ? "!bg-[#0b3e33] !text-[#f6f4ee]" : solActive ? "text-forest" : "text-ink-2"
                }`}
                aria-expanded={solOpen}
                aria-controls="menu-solutions"
                onClick={onSolClick}
              >
                Solutions
                <Chevron open={solOpen} />
              </button>

              <div
                id="menu-solutions"
                data-open={solOpen}
                inert={!solOpen}
                className="mega absolute top-full left-4 right-4 sm:left-8 sm:right-8 pt-2"
              >
                <div className="mega-panel relative overflow-hidden rounded-[24px] px-4 pt-5 pb-4 xl:px-5">
                  <p className="font-jura font-semibold text-[14px] text-gold px-3 mb-2">Solutions</p>
                  <ul className="relative grid grid-cols-3 gap-2">
                    {solutions.map((s, i) => {
                      const current = pathname === `/solutions/${s.slug}`;
                      return (
                        <li key={s.slug}>
                          <Link
                            href={`/solutions/${s.slug}`}
                            aria-current={current ? "page" : undefined}
                            onClick={() => setSolOpen(false)}
                            style={{ "--i": i } as React.CSSProperties}
                            className={`mega-item group relative flex items-center gap-4 rounded-[18px] p-2.5 pr-4 outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                              current ? "is-current" : ""
                            }`}
                          >
                            <span className="mega-thumb relative flex-none w-[60px] h-[60px] rounded-[14px] overflow-hidden">
                              <Image src={s.image.src} alt="" fill sizes="60px" className="object-cover" />
                              <span className="absolute bottom-1 right-1 w-6 h-6 rounded-[7px] bg-[#f6f4ee] text-[#0b3e33] flex items-center justify-center">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  {SOLUTION_ICONS[s.slug]}
                                </svg>
                              </span>
                            </span>
                            <span className="min-w-0 font-roboto font-bold text-[20px] leading-tight tracking-[-0.015em] text-[#f6f4ee]">{s.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`${linkCls} ${isActive(l.href) ? "text-forest" : "text-ink-2"}`}
              >
                {tr(l.fr, l.en)}
              </Link>
            ))}
          </nav>

          {/* Desktop actions: outlined + filled */}
          <div className="hidden lg:flex items-center gap-3 ml-auto">
            <LangSwitch />
            <ThemeToggle soft />
            {signedIn ? (
              <Link
                href="/tableau-de-bord"
                className="inline-flex items-center h-[44px] px-5 rounded-[10px] bg-brand text-white font-jura font-bold text-[14px] transition-all hover:brightness-110 active:scale-[0.97]"
              >
                {tr("Mon espace", "My account")}
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  className="inline-flex items-center h-[44px] px-5 rounded-[10px] bg-forest/[0.05] text-forest font-jura font-bold text-[14px] transition-[background-color,transform] duration-150 hover:bg-forest/[0.09] active:scale-[0.97]"
                >
                  {tr("Se connecter", "Sign in")}
                </Link>
                <Link
                  href="/inscription"
                  className="inline-flex items-center h-[44px] px-5 rounded-[10px] bg-brand text-white font-jura font-bold text-[14px] shadow-xs transition-all hover:brightness-110 active:scale-[0.97]"
                >
                  {tr("Ouvrir un compte", "Open an account")}
                </Link>
              </>
            )}
          </div>

          {/* Mobile: logo + burger only; everything else lives in the drawer */}
          <ThemeToggle bare className="lg:hidden ml-auto" />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden ml-1 -mr-2 w-[48px] h-[48px] flex items-center justify-center rounded-[10px] text-forest active:bg-surface-2 transition-colors"
            aria-label={tr("Ouvrir le menu", "Open menu")}
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <path d="M4 8h16M4 16h10" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          id="menu-mobile"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="lg:hidden fixed inset-0 z-[100] bg-cream text-navy flex flex-col overflow-y-auto overscroll-contain menu-in"
        >
          <div className="absolute inset-x-0 bottom-0 h-[45%] pointer-events-none select-none opacity-25 woven" style={{ backgroundSize: "300px auto" }} aria-hidden="true" />

          {/* Same bar, burger turned into a close button */}
          <div
            className="relative z-10 flex items-center justify-between px-4 sm:px-8 border-b border-line bg-cream"
            style={{ minHeight: "calc(var(--nav-h) + env(safe-area-inset-top))", paddingTop: "env(safe-area-inset-top)" }}
          >
            <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5" aria-label={tr("KUSA, accueil", "KUSA, home")}>
              <Image src="/images/kusa-logo-icon.png" alt="" width={41} height={38} className="object-contain" />
              <span className="font-jura font-bold text-[24px] leading-none tracking-[-0.04em] text-forest">kusa</span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setMobileOpen(false)}
              className="-mr-2 w-[48px] h-[48px] rounded-[10px] flex items-center justify-center text-forest active:bg-surface-2"
              aria-label={tr("Fermer le menu", "Close menu")}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="relative z-10 flex-1 px-4 sm:px-8 pt-4 pb-8 flex flex-col gap-6">
            <nav aria-label={tr("Menu principal", "Main menu")}>
              <ul className="flex flex-col">
                {/* Solutions: one row that drops the three solutions open */}
                <li className="drawer-item" style={{ animationDelay: "60ms" }}>
                  <button
                    type="button"
                    onClick={() => setMSolOpen((o) => !o)}
                    aria-expanded={mSolOpen}
                    aria-controls="m-solutions"
                    className={`w-full flex items-center justify-between min-h-[60px] px-1 font-junge text-[28px] leading-none transition-colors ${
                      mSolOpen || solActive ? "text-gold" : "text-forest"
                    }`}
                  >
                    Solutions
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${mSolOpen ? "bg-gold text-on-gold rotate-180" : "bg-surface-2 text-forest"}`}
                      aria-hidden="true"
                    >
                      <svg width="14" height="14" viewBox="0 0 12 12" fill="none">
                        <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>
                  <div
                    id="m-solutions"
                    className="grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ gridTemplateRows: mSolOpen ? "1fr" : "0fr" }}
                  >
                    <div className="overflow-hidden">
                      <ul className="grid grid-cols-1 gap-2 pt-1 pb-4" inert={!mSolOpen}>
                        {solutions.map((s, i) => (
                          <li key={s.slug} className={mSolOpen ? "drawer-item" : ""} style={{ animationDelay: `${i * 60}ms` }}>
                            <Link
                              href={`/solutions/${s.slug}`}
                              onClick={() => setMobileOpen(false)}
                              aria-current={pathname === `/solutions/${s.slug}` ? "page" : undefined}
                              className="relative flex items-center gap-3.5 min-h-[72px] pl-3 pr-4 rounded-[16px] bg-surface border border-line overflow-hidden active:scale-[0.98] transition-transform"
                            >
                              <span className="absolute top-0 right-0 w-[44px] h-[42px] overflow-hidden rounded-tr-[16px] opacity-90" aria-hidden="true">
                                <Image src="/images/product-pattern-motif.png" alt="" width={88} height={84} className="w-full h-full object-cover" />
                              </span>
                              <span className="flex-none w-12 h-12 rounded-[12px] bg-mint flex items-center justify-center text-forest">
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  {SOLUTION_ICONS[s.slug]}
                                </svg>
                              </span>
                              <span className="flex flex-col min-w-0 pr-8">
                                <span className="font-roboto font-bold text-[17px] text-forest">{s.name}</span>
                                <span className="font-jura font-semibold text-[13.5px] leading-[1.35] text-slate line-clamp-2">{s.setup}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>

                {[...LINKS, { href: "/contact", fr: "Contacter le service", en: "Contact us" }].map((l, i) => (
                  <li key={l.href} className="drawer-item border-t border-line" style={{ animationDelay: `${120 + i * 50}ms` }}>
                    <Link
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className={`flex items-center justify-between min-h-[60px] px-1 font-junge text-[28px] leading-none transition-colors active:text-gold ${
                        isActive(l.href) ? "text-gold" : "text-forest"
                      }`}
                    >
                      {tr(l.fr, l.en)}
                      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="text-slate">
                        <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="drawer-item flex items-center justify-between gap-4 rounded-[14px] bg-surface border border-line px-4 py-2" style={{ animationDelay: "440ms" }}>
              <span className="font-jura font-bold text-[15px] text-forest">{tr("Apparence", "Appearance")}</span>
              <ThemeToggle />
            </div>

            <div className="drawer-item -mt-3 flex items-center justify-between gap-4 rounded-[14px] bg-surface border border-line pl-4 pr-1.5 py-1.5" style={{ animationDelay: "480ms" }}>
              <span className="font-jura font-bold text-[15px] text-forest">{tr("Langue", "Language")}</span>
              <LangSegment />
            </div>
          </div>

          {/* Actions in the thumb zone */}
          <div className="sticky bottom-0 z-10 px-4 sm:px-8 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] bg-cream border-t border-line">
            {signedIn ? (
              <Link href="/tableau-de-bord" onClick={() => setMobileOpen(false)} className="w-full h-[52px] rounded-full bg-brand text-white font-jura font-bold text-[16px] flex items-center justify-center active:scale-[0.98] transition-transform">
                {tr("Mon espace", "My account")}
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/connexion" onClick={() => setMobileOpen(false)} className="h-[52px] rounded-full bg-surface border border-line-2 text-forest font-jura font-bold text-[15px] flex items-center justify-center active:scale-[0.98] transition-transform">
                  {tr("Se connecter", "Sign in")}
                </Link>
                <Link href="/inscription" onClick={() => setMobileOpen(false)} className="h-[52px] rounded-full bg-brand text-white font-jura font-bold text-[15px] flex items-center justify-center active:scale-[0.98] transition-transform">
                  {tr("Ouvrir un compte", "Open an account")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
