import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang, makeTr, type Lang } from "@/lib/i18n";

/** The visitor's language, from the cookie the language switcher sets. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}

/** Server components: `const tr = await getTr();` then `tr("Bonjour", "Hello")`. */
export async function getTr() {
  return makeTr(await getLang());
}
