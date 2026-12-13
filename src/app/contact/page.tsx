import type { Metadata } from "next";
import { AuthShell } from "@/components/kusa/AuthShell";
import { ContactForm } from "@/components/kusa/forms";
import { CONTACT_EMAIL } from "@/lib/content";
import { getTr } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return {
    title: tr("Contacter le service", "Contact us"),
    description: tr(
      "Une démo, une question sur les tarifs ou l'intégration : écrivez au service KUSA.",
      "A demo, a question about pricing or integration: write to the KUSA team.",
    ),
  };
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ objet?: string }> }) {
  const { objet } = await searchParams;
  const tr = await getTr();
  return (
    <AuthShell
      title={tr("Contacter le service", "Contact us")}
      intro={
        <>
          {tr(
            "Une démo, une question sur les tarifs, l'intégration ou votre compte : laissez-nous un message, nous vous répondons par email. Vous pouvez aussi écrire à",
            "A demo, a question about pricing, integration or your account: leave us a message and we will reply by email. You can also write to",
          )}{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-forest underline underline-offset-4 decoration-gold">
            {CONTACT_EMAIL}
          </a>
          .
        </>
      }
      asideTitle={tr("Une vraie personne vous répond, en français.", "A real person replies to you, in French.")}
    >
      <ContactForm subject={objet} />
    </AuthShell>
  );
}
