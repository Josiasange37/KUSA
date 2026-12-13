import type { Metadata } from "next";
import { AuthFrame } from "@/components/kusa/AuthFrame";
import { SignUpFlow } from "@/components/kusa/SignUpFlow";
import { getTr } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("Ouvrir un compte", "Open an account"),
    description: tr(
      "Créez votre compte KUSA avec un email et un mot de passe. Gratuit, sans abonnement.",
      "Create your KUSA account with an email and a password. Free, no subscription.",
    ),
  };
}

export default async function SignUpPage() {
  const tr = await getTr();
  return (
    <AuthFrame
      phrases={[
        [tr("Encaissez partout,", "Get paid anywhere,"), tr("sans monnaie.", "no change needed.")],
        [tr("Un seul compte,", "One account,"), tr("tous les paiements.", "every payment.")],
        [tr("Un lien WhatsApp,", "A WhatsApp link,"), tr("et c'est payé.", "and it's paid.")],
        [tr("Au comptoir", "At the counter"), tr("comme en ligne.", "and online.")],
      ]}
      card={{ amount: "15 000 XAF", method: tr("Orange Money · à l'instant", "Orange Money · just now") }}
    >
      <SignUpFlow />
    </AuthFrame>
  );
}
