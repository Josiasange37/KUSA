import Link from "next/link";
import type { Tr } from "@/lib/i18n";
import { Arrow } from "@/components/kusa/home";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

/* Three ways to start, from no-code to full API. */
const START_ICONS = {
  account: (
    <>
      <path d="M3 9.5 4.5 4h15L21 9.5" />
      <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12.5V20h14v-7.5" />
      <path d="M10 20v-4h4v4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  api: (
    <>
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
    </>
  ),
};

const startSteps = (tr: Tr) => [
  {
    icon: START_ICONS.account,
    title: tr("Ouvrez votre compte", "Open your account"),
    text: tr(
      "Un email et un mot de passe suffisent. Votre espace marchand est prêt en quelques minutes.",
      "An email and a password are enough. Your merchant space is ready in a few minutes."
    ),
    cta: { href: "/inscription", label: tr("Ouvrir un compte", "Open an account") },
  },
  {
    icon: START_ICONS.link,
    title: tr("Créez un lien de paiement", "Create a payment link"),
    text: tr(
      "Aucun code. Partagez le lien sur WhatsApp, par SMS ou par email, et soyez payé.",
      "No code. Share the link on WhatsApp, by SMS or by email, and get paid."
    ),
    cta: { href: "/tableau-de-bord/liens", label: tr("Créer un lien", "Create a link") },
  },
  {
    icon: START_ICONS.api,
    title: tr("Intégrez l'API", "Integrate the API"),
    text: tr(
      "Contrôle total pour les développeurs : des endpoints clairs et documentés, un sandbox gratuit.",
      "Full control for developers: clear, documented endpoints and a free sandbox."
    ),
    cta: { href: "/developpeurs", label: tr("Voir la documentation", "Read the docs") },
  },
];

/** "Comment démarrer": three ways in, from a no-code link to the full API. */
export function GetStarted({ tr }: { tr: Tr }) {
  return (
    <section aria-labelledby="demarrer-h" className="bg-surface py-16 sm:py-20 lg:py-[96px] border-t border-line-2">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-8 xl:px-0 flex flex-col gap-10 sm:gap-12">
        <div className="flex flex-col items-center text-center gap-3 max-w-[640px] mx-auto">
          <h2 id="demarrer-h" className="font-junge text-[30px] sm:text-[40px] leading-[112%] text-forest">
            {tr("Comment démarrer", "How to get started")}
          </h2>
          <p className="font-jura font-bold text-[15px] sm:text-[17px] leading-[155%] text-ink-2">
            {tr(
              "Choisissez la solution qui convient à votre activité : du lien sans code à l'intégration complète de l'API.",
              "Pick what suits your business: from a no-code link to a full API integration."
            )}
          </p>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {startSteps(tr).map((st, i) => (
            <li key={st.title} className="h-full">
              <ScrollReveal direction="up" delay={80 + i * 100} distance={22} className="h-full">
                <div
                  className="h-full flex flex-col items-center text-center gap-4 px-6 sm:px-8 pt-8 pb-8 rounded-[20px] bg-surface"
                  style={{
                    border: "1px solid var(--color-line)",
                    boxShadow: "0 1px 2px rgba(11, 62, 51, 0.04), 0 18px 40px -20px rgba(11, 62, 51, 0.18)",
                  }}
                >
                  <span className="w-14 h-14 rounded-[14px] bg-mint flex items-center justify-center text-forest" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      {st.icon}
                    </svg>
                  </span>
                  <h3 className="font-roboto font-bold text-[21px] leading-[125%] tracking-[-0.01em] text-forest text-balance">{st.title}</h3>
                  <p className="font-inter text-[15px] leading-[160%] text-ink-2 max-w-[300px]">{st.text}</p>
                  <Link
                    href={st.cta.href}
                    className="mt-auto inline-flex items-center gap-2 h-[44px] px-5 rounded-[10px] bg-brand text-white font-jura font-bold text-[14.5px] transition-[filter] duration-150 hover:brightness-110"
                  >
                    {st.cta.label}
                    <Arrow />
                  </Link>
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
