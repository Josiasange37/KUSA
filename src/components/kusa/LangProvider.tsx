"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANG, makeTr, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>(DEFAULT_LANG);

/* Set once in the root layout from the cookie, so client components render
   the same language as the server on first paint. */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Client components: `const tr = useTr();` then `tr("Bonjour", "Hello")`. */
export function useTr() {
  const lang = useLang();
  return useMemo(() => makeTr(lang), [lang]);
}
