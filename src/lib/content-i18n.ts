/* Language-aware access to the shared content. Safe in server and client code. */
import { BUSINESS_TYPES, CONTACT_SUBJECTS, FAQ, SECTORS, SOLUTIONS } from "@/lib/content";
import { BUSINESS_TYPES_EN, CONTACT_SUBJECTS_EN, FAQ_EN, SECTORS_EN, SOLUTIONS_EN } from "@/lib/content-en";
import type { Lang } from "@/lib/i18n";

export const solutionsFor = (lang: Lang) => (lang === "en" ? SOLUTIONS_EN : SOLUTIONS);
export const sectorsFor = (lang: Lang) => (lang === "en" ? SECTORS_EN : SECTORS);
export const faqFor = (lang: Lang) => (lang === "en" ? FAQ_EN : FAQ);

/** Options whose submitted value stays French (validated server-side) with a translated label. */
export type Option = { value: string; label: string };
const withLabels = (values: string[], en: string[], lang: Lang): Option[] =>
  values.map((value, i) => ({ value, label: lang === "en" ? (en[i] ?? value) : value }));

export const businessTypeOptions = (lang: Lang) => withLabels(BUSINESS_TYPES, BUSINESS_TYPES_EN, lang);
export const contactSubjectOptions = (lang: Lang) => withLabels(CONTACT_SUBJECTS, CONTACT_SUBJECTS_EN, lang);
