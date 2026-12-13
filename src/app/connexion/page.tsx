import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/kusa/AuthFrame";
import { NewPasswordForm, ResetForm, SignInForm } from "@/components/kusa/forms";
import { getTr } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("Se connecter", "Sign in"),
    description: tr("Connectez-vous à votre espace KUSA.", "Sign in to your KUSA account."),
  };
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string; oubli?: string; erreur?: string; uid?: string; token?: string }>;
}) {
  const { suite, oubli, erreur, uid, token } = await searchParams;
  const forgot = oubli === "1";
  const resetting = oubli === "2";
  const linkCls = "text-forest underline underline-offset-4 decoration-gold";
  const tr = await getTr();

  return (
    <AuthFrame
      phrases={[
        [tr("Vos encaissements", "Your payments"), tr("vous attendent.", "are waiting for you.")],
        [tr("Chaque paiement,", "Every payment,"), tr("suivi en direct.", "tracked live.")],
        [tr("Un seul historique,", "One history,"), tr("tous vos clients.", "all your customers.")],
      ]}
      card={{ amount: "45 000 XAF", method: tr("MTN MoMo · à l'instant", "MTN MoMo · just now") }}
    >
      <div className="flex-1 flex items-start lg:items-center px-5 sm:px-10 lg:px-14 pt-[8svh] pb-12 lg:py-12">
        <div className="w-full max-w-[460px] flex flex-col gap-6 step-in">
          <div className="flex flex-col gap-3">
            <h1 className="font-junge text-[36px] sm:text-[48px] leading-[110%] tracking-[-0.02em] text-forest">
              {forgot
                ? tr("Mot de passe oublié", "Forgot password")
                : resetting
                  ? tr("Choisir un nouveau mot de passe", "Choose a new password")
                  : tr("Bon retour", "Welcome back")}
            </h1>
            <p className="font-jura font-semibold text-[16px] sm:text-[17px] leading-[155%] text-slate">
              {forgot
                ? tr(
                    "Indiquez l'email de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.",
                    "Enter your account email: we will send you a link to choose a new password.",
                  )
                : resetting
                  ? tr(
                      "Choisissez un nouveau mot de passe pour sécuriser votre compte KUSA.",
                      "Choose a new password to secure your KUSA account.",
                    )
                  : tr(
                      "Connectez-vous à votre espace KUSA avec votre email et votre mot de passe.",
                      "Sign in to your KUSA account with your email and password.",
                    )}
            </p>
          </div>

          {erreur && (
            <div role="alert" className="rounded-[12px] bg-err-bg border border-err-line px-4 py-3 font-inter text-[14.5px] text-err-ink">
              {tr(
                "Ce lien n'est plus valide. Connectez-vous ou demandez un nouveau lien.",
                "This link is no longer valid. Sign in or request a new link.",
              )}
            </div>
          )}

          {forgot ? <ResetForm /> : resetting ? <NewPasswordForm uid={uid} token={token} /> : <SignInForm next={suite} />}

          <p className="font-jura font-bold text-[15px] text-slate pt-2">
            {forgot || resetting ? (
              <Link href="/connexion" className={linkCls}>
                {tr("Retour à la connexion", "Back to sign in")}
              </Link>
            ) : (
              <>
                {tr("Nouveau sur KUSA ?", "New to KUSA?")}{" "}
                <Link href="/inscription" className={linkCls}>
                  {tr("Ouvrir un compte", "Open an account")}
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </AuthFrame>
  );
}
