import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/kusa/AuthFrame";
import { django } from "@/lib/backend/django";
import { getTr } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("Confirmer votre email", "Confirm your email"),
    robots: { index: false },
  };
}

export const dynamic = "force-dynamic";

type Outcome = "verified" | "invalid" | "unavailable";

async function verify(token: string | undefined): Promise<Outcome> {
  if (!token || token.length > 512) return "invalid";
  const result = await django<{ data: { verified: boolean } }>("/auth/email/verify", { method: "POST", body: { token } });
  if (result.ok) return "verified";
  return result.error.code === "invalid_verification_link" ? "invalid" : "unavailable";
}

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const outcome = await verify(Array.isArray(token) ? token[0] : token);
  const tr = await getTr();
  const primary =
    "inline-flex justify-center items-center h-[50px] px-7 rounded-full bg-brand text-white font-jura font-bold text-[15px] shadow-md transition-all hover:brightness-110 active:scale-95 w-full sm:w-auto";
  const linkCls = "text-forest underline underline-offset-4 decoration-gold";

  const copy = {
    verified: {
      title: tr("Adresse confirmée", "Email confirmed"),
      lead: tr(
        "Merci : votre adresse email est confirmée. C'est à elle que KUSA écrira pour vos paiements, vos reversements et la sécurité de votre compte.",
        "Thank you: your email address is confirmed. This is where KUSA will write about your payments, payouts and account security.",
      ),
    },
    invalid: {
      title: tr("Ce lien a expiré", "This link has expired"),
      lead: tr(
        "Ce lien de confirmation n'est plus valide. Il reste actif 3 jours, et seul le dernier lien envoyé fonctionne pour votre adresse actuelle.",
        "This confirmation link is no longer valid. Links stay active for 3 days, and only a link sent to your current address works.",
      ),
    },
    unavailable: {
      title: tr("Confirmation impossible pour l'instant", "We can't confirm right now"),
      lead: tr(
        "Le service KUSA est momentanément indisponible. Votre lien reste valable : réessayez dans un instant.",
        "The KUSA service is briefly unavailable. Your link is still valid: try again in a moment.",
      ),
    },
  }[outcome];

  return (
    <AuthFrame
      phrases={[
        [tr("Une adresse confirmée,", "A confirmed address,"), tr("un compte plus sûr.", "a safer account.")],
        [tr("Chaque paiement,", "Every payment,"), tr("suivi en direct.", "tracked live.")],
      ]}
      card={{ amount: "45 000 XAF", method: tr("MTN MoMo · à l'instant", "MTN MoMo · just now") }}
    >
      <div className="flex-1 flex items-start lg:items-center px-5 sm:px-10 lg:px-14 pt-[8svh] pb-12 lg:py-12">
        <div className="w-full max-w-[460px] flex flex-col gap-6 step-in">
          {outcome === "verified" && (
            <span className="w-12 h-12 rounded-full bg-ok text-white flex items-center justify-center" aria-hidden="true">
              <svg width="20" height="16" viewBox="0 0 9 7" fill="none">
                <path d="M1 3.5L3.33333 5.5L8 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
          <div className="flex flex-col gap-3">
            <h1 className="font-junge text-[36px] sm:text-[48px] leading-[110%] tracking-[-0.02em] text-forest text-balance">{copy.title}</h1>
            <p className="font-jura font-semibold text-[16px] sm:text-[17px] leading-[155%] text-slate">{copy.lead}</p>
          </div>

          {outcome === "invalid" && (
            <div role="alert" className="rounded-[12px] bg-err-bg border border-err-line px-4 py-3 font-inter text-[14.5px] leading-[150%] text-err-ink">
              {tr(
                "Connectez-vous, puis choisissez « Renvoyer l'email » en haut de votre espace marchand : un nouveau lien part aussitôt.",
                "Sign in, then choose “Renvoyer l'email” (resend the email) at the top of your merchant area: a new link goes out right away.",
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {outcome === "verified" ? (
              <Link href="/tableau-de-bord" className={primary}>
                {tr("Accéder à mon espace", "Go to my account")}
              </Link>
            ) : outcome === "invalid" ? (
              <Link href="/connexion?suite=/tableau-de-bord" className={primary}>
                {tr("Se connecter", "Sign in")}
              </Link>
            ) : (
              <Link href={`/verifier-email?token=${encodeURIComponent(Array.isArray(token) ? token[0] : token ?? "")}`} className={primary} prefetch={false}>
                {tr("Réessayer", "Try again")}
              </Link>
            )}
            <Link href="/contact" className={`font-jura font-bold text-[15px] ${linkCls}`}>
              {tr("Contacter le service", "Contact support")}
            </Link>
          </div>
        </div>
      </div>
    </AuthFrame>
  );
}
