import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fmtXAF } from "@/lib/demo-data";
import { django, isBackendConfigured } from "@/lib/backend/django";
import type { DjangoPublicPaymentLink } from "@/lib/backend/types";

export const metadata: Metadata = {
  title: "Lien de paiement",
  robots: { index: false, follow: false },
};

export default async function PublicPaymentLinkPage({ params }: { params: Promise<{ publicId: string }> }) {
  if (!isBackendConfigured()) notFound();
  const { publicId } = await params;
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(publicId)) notFound();

  const result = await django<{ data: DjangoPublicPaymentLink }>(`/public/payment-links/${encodeURIComponent(publicId)}`);
  if (!result.ok) {
    if (result.status === 404) notFound();
    throw new Error("Payment link could not be loaded.");
  }
  const link = result.data.data;
  const active = link.status === "active";

  return (
    <section className="max-w-[560px] mx-auto px-5 py-16 sm:py-24">
      <div className="rounded-[24px] bg-surface border border-line p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
        <div className="flex flex-col gap-2">
          <p className="font-jura font-bold text-[12px] uppercase tracking-wide text-slate">Paiement demandé par</p>
          <h1 className="font-junge text-[32px] sm:text-[38px] leading-tight text-forest">{link.merchant_name}</h1>
        </div>

        <div className="rounded-[16px] bg-surface-2 px-5 py-5">
          <p className="font-jura font-bold text-[13px] text-slate">Motif</p>
          <p className="mt-1 font-roboto font-bold text-[18px] text-forest">{link.label}</p>
          <p className="mt-4 font-jura font-bold text-[13px] text-slate">Montant</p>
          <p className="mt-1 font-roboto font-bold text-[28px] text-forest tabular-nums">{link.amount_xaf == null ? "Montant libre" : fmtXAF(link.amount_xaf)}</p>
        </div>

        {active ? (
          <div role="status" className="rounded-[14px] border border-gold bg-[#DBAE40]/10 px-4 py-4">
            <p className="font-roboto font-bold text-[15px] text-forest">Paiements en préparation</p>
            <p className="mt-1 font-inter text-[13.5px] leading-[150%] text-ink-2">Ce lien est enregistré en environnement de test. Les partenaires de paiement KUSA ne sont pas encore activés : aucun paiement ne peut être effectué ni débité.</p>
          </div>
        ) : (
          <div role="status" className="rounded-[14px] bg-surface-2 px-4 py-4">
            <p className="font-roboto font-bold text-[15px] text-forest">{link.status === "expired" ? "Ce lien a expiré" : "Ce lien n'est plus actif"}</p>
            <p className="mt-1 font-inter text-[13.5px] leading-[150%] text-ink-2">Demandez un nouveau lien de paiement à {link.merchant_name}.</p>
          </div>
        )}
      </div>
    </section>
  );
}
