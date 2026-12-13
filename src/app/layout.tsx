import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Navbar } from "@/components/kusa/Navbar";
import { Footer } from "@/components/kusa/Footer";
import { getDemoUser, isDemoAuthAllowed } from "@/lib/demo-session";
import { hasSessionCookie, isBackendConfigured } from "@/lib/backend/django";
import { SiteChrome } from "@/components/kusa/theme";
import { THEME_INIT } from "@/lib/theme-init";
import { getLang } from "@/lib/i18n-server";
import { makeTr } from "@/lib/i18n";
import { LangProvider } from "@/components/kusa/LangProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0B3E33",
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const tr = makeTr(lang);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://kusa-five.vercel.app"),
    title: {
      default: tr(
        "KUSA, l'infrastructure de paiement des entreprises africaines",
        "KUSA, the payment infrastructure for African businesses"
      ),
      template: "%s · KUSA",
    },
    description: tr(
      "Boutiques, supermarchés, bars, hôtels et startups : encaissez Orange Money, MTN Mobile Money et les cartes en XAF, au comptoir, par lien ou par API, sur un seul compte KUSA.",
      "Shops, supermarkets, bars, hotels and startups: collect Orange Money, MTN Mobile Money and card payments in XAF, at the counter, by link or by API, from a single KUSA account."
    ),
    icons: { icon: "/images/kusa-logo-icon.png", apple: "/images/kusa-logo-icon.png" },
    openGraph: {
      type: "website",
      locale: lang === "en" ? "en_GB" : "fr_CM",
      siteName: "KUSA",
      images: ["/images/hero-woman-hires.png"],
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // A cookie check is enough for the navbar; the dashboard validates the session.
  const signedIn = isBackendConfigured()
    ? await hasSessionCookie()
    : isDemoAuthAllowed()
      ? Boolean(await getDemoUser())
      : false;
  const lang = await getLang();
  return (
    <html lang={lang} data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen flex flex-col">
        <Script id="kusa-theme" strategy="beforeInteractive">
          {THEME_INIT}
        </Script>
        <a className="skip" href="#contenu">
          {lang === "en" ? "Skip to content" : "Aller au contenu"}
        </a>
        <LangProvider lang={lang}>
        <SiteChrome>
          <Navbar signedIn={signedIn} />
          <div aria-hidden="true" style={{ height: "calc(var(--nav-h) + env(safe-area-inset-top))" }} />
        </SiteChrome>
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <SiteChrome>
          <Footer />
        </SiteChrome>
        </LangProvider>
      </body>
    </html>
  );
}
