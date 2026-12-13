import Image from "next/image";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/content";
import type { Tr } from "@/lib/i18n";
import { getTr } from "@/lib/i18n-server";
import { InView } from "@/components/kusa/InView";
import { MotifCluster } from "@/components/kusa/Motif";

const columns = (tr: Tr): { title: string; links: { href: string; label: string }[] }[] => [
  {
    title: "Solutions",
    links: [
      { href: "/solutions/paiement-en-boutique", label: tr("Paiement en boutique", "In-store payment") },
      { href: "/solutions/paiement-en-ligne", label: tr("Paiement en ligne", "Online payment") },
      { href: "/solutions/liens-de-paiement", label: tr("Liens de paiement", "Payment links") },
      { href: "/tarifs", label: tr("Tarifs", "Pricing") },
    ],
  },
  {
    title: tr("Entreprise", "Company"),
    links: [
      { href: "/", label: tr("Accueil", "Home") },
      { href: "/a-propos", label: tr("À propos", "About") },
      { href: "/contact", label: tr("Contacter le service", "Contact us") },
      { href: "/#questions", label: "FAQ" },
    ],
  },
  {
    title: tr("Développeurs", "Developers"),
    links: [
      { href: "/developpeurs", label: "Documentation" },
      { href: "/developpeurs#reference", label: tr("Référence API", "API reference") },
      { href: "/developpeurs#webhooks", label: "Webhooks" },
      { href: "/developpeurs#environnements", label: tr("Environnement de test", "Test environment") },
    ],
  },
  {
    title: tr("Mon compte", "My account"),
    links: [
      { href: "/inscription", label: tr("Ouvrir un compte", "Open an account") },
      { href: "/connexion", label: tr("Se connecter", "Sign in") },
      { href: "/connexion?oubli=1", label: tr("Mot de passe oublié", "Forgot password") },
    ],
  },
];

const PARTNER_LOGOS = [
  { src: "/images/partner-orange.png", alt: "Orange Money", w: 36, h: 36 },
  { src: "/images/partner-mtn.png", alt: "MTN Mobile Money", w: 61, h: 36 },
  { src: "/images/partner-visa.png", alt: "Visa", w: 69, h: 30 },
  { src: "/images/partner-mastercard.png", alt: "Mastercard", w: 53, h: 36 },
  { src: "/images/partner-paypal.png", alt: "PayPal", w: 41, h: 36 },
];

export async function Footer() {
  const tr = await getTr();
  return (
    <footer className="relative w-full bg-surface overflow-hidden border-t border-line">
      <MotifCluster steps={5} corner="tl" seed={4} className="absolute top-0 left-0 w-[56px] sm:w-[90px] opacity-90" />
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 pt-16 sm:pt-20 flex flex-col gap-12 sm:gap-14">
        {/* Statement + link columns */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[1.4fr_repeat(4,1fr)] gap-x-6 gap-y-10">
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex flex-col gap-3 max-w-[380px]">
            <p className="font-roboto font-bold text-[17px] leading-[140%] text-forest">
              {tr("KUSA est un service d'intégration technique.", "KUSA is a technical integration service.")}
            </p>
            <p className="font-inter text-[14px] leading-[160%] text-ink-2">
              {tr(
                "Nous ne sommes ni un établissement de paiement, ni un PSP. Nous facilitons uniquement l'intégration des API de paiement officielles.",
                "We are neither a payment institution nor a PSP. We only make it easier to integrate the official payment APIs."
              )}
            </p>
          </div>
          <nav aria-label={tr("Pied de page", "Footer")} className="contents">
            {columns(tr).map((col) => (
              <div key={col.title} className="flex flex-col items-start gap-4">
                <h3 className="font-inter font-semibold text-[14px] text-forest">{col.title}</h3>
                <ul className="flex flex-col gap-1 lg:gap-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-flex items-center min-h-[40px] lg:min-h-0 font-inter text-[14.5px] leading-[18px] text-forest/80 underline decoration-transparent decoration-gold underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-forest hover:decoration-gold"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Partners · contact */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <ul className="flex flex-wrap items-center gap-x-7 gap-y-4" aria-label={tr("Moyens de paiement", "Payment methods")}>
            {PARTNER_LOGOS.map((p) => (
              <li key={p.alt}>
                <Image src={p.src} alt={p.alt} width={p.w * 2} height={p.h * 2} className="object-contain" style={{ width: p.w, height: p.h }} />
              </li>
            ))}
          </ul>
          <div className="flex flex-col md:items-end gap-0.5 font-inter text-[14px]">
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-forest underline decoration-gold underline-offset-4">
              {CONTACT_EMAIL}
            </a>
            <span className="text-ink-2">{tr("Réponse en français, par email", "Replies in French, by email")}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-inter text-[13.5px] text-ink-2">
          <p>© {new Date().getFullYear()} {tr("KUSA, par Freemo. Tous droits réservés.", "KUSA, by Freemo. All rights reserved.")}</p>
          <p>{tr("Encaisser, simplement.", "Get paid, simply.")}</p>
        </div>
      </div>

      {/* The name, edge to edge, rising letter by letter */}
      <InView className="w-full flex justify-center select-none pointer-events-none mt-6 sm:mt-10">
        <p
          aria-hidden="true"
          className="mask-line font-jura font-bold text-forest whitespace-nowrap leading-[0.76] tracking-[-0.06em] -mb-[0.06em]"
          style={{ fontSize: "min(43vw, 640px)" }}
        >
          {"kusa".split("").map((ch, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>
              {ch}
            </span>
          ))}
        </p>
      </InView>
    </footer>
  );
}
