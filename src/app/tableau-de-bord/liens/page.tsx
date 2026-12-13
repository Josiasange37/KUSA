import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getDashboard } from "@/lib/dashboard";
import { DemoNote, PageHead } from "@/components/dashboard/ui";
import { LinksManager } from "@/components/dashboard/LinksManager";

export const metadata: Metadata = { title: "Liens de paiement" };

export default async function LinksPage() {
  const { user, data, activeApplication, demo } = await getDashboard();
  return (
    <>
      <PageHead title="Liens de paiement" sub={activeApplication ? `Application : ${activeApplication.name} · à envoyer par WhatsApp, SMS ou email.` : "À envoyer par WhatsApp, SMS ou email. Sans site, sans code."} />
      {!demo && !activeApplication ? (
        <div className="rounded-[18px] bg-surface border border-line px-6 py-10 text-center flex flex-col items-center gap-3">
          <p className="font-roboto font-bold text-[17px] text-forest">Créez une application pour commencer</p>
          <p className="font-inter text-[14px] text-slate max-w-[420px]">Chaque lien et chaque transaction appartient à une application.</p>
          <Link href="/tableau-de-bord/applications" className="inline-flex items-center h-[44px] px-5 rounded-full bg-brand text-white font-jura font-bold text-[14px]">Créer une application</Link>
        </div>
      ) : (
        <Suspense>
          <LinksManager initial={data.links} business={user.business} applicationId={activeApplication?.id ?? null} demo={demo} />
        </Suspense>
      )}
    </>
  );
}
