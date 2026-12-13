/* Shared by server and client: the two site languages and the picker helper.
   French is the source language; every string is written as tr("fr", "en"). */
export type Lang = "fr" | "en";

export const LANG_COOKIE = "kusa-lang";
export const DEFAULT_LANG: Lang = "fr";

export const isLang = (v: unknown): v is Lang => v === "fr" || v === "en";

export type Tr = (fr: string, en: string) => string;

export const makeTr =
  (lang: Lang): Tr =>
  (fr, en) =>
    lang === "en" ? en : fr;
