"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import "./globals.css";

// Replaces the root layout when it fails, so the language cookie cannot be
// read here: the page speaks both languages.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="fr" data-theme="light">
      <body className="min-h-screen bg-cream text-forest">
        <main className="mx-auto flex min-h-screen max-w-[640px] flex-col justify-center gap-6 px-4 py-16 sm:px-8">
          <h1 className="font-junge text-[34px] leading-[110%] tracking-[-0.02em] sm:text-[44px]">
            Une erreur est survenue
          </h1>
          <p className="font-jura text-[17px] font-semibold leading-[155%] text-ink-2">
            La page n&apos;a pas pu s&apos;afficher. Réessayez dans un instant.
            <span lang="en" className="mt-2 block font-normal">
              Something went wrong and this page could not load. Please try again.
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={reset}
              className="font-inter cursor-pointer rounded-full bg-brand px-6 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Réessayer · <span lang="en">Try again</span>
            </button>
            {/* A plain link: the router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="font-inter text-[15px] font-semibold underline underline-offset-4">
              Accueil · <span lang="en">Home</span>
            </a>
          </div>
          {error.digest ? (
            <p className="font-inter text-[13px] text-ink-2">Référence · <span lang="en">Reference</span> : {error.digest}</p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
