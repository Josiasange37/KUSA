import type { Metadata } from "next";
import { ApplicationsManager } from "@/components/dashboard/ApplicationsManager";
import { DemoNote, PageHead } from "@/components/dashboard/ui";
import { getDashboard } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  const { applications, demo } = await getDashboard();
  if (demo) {
    return (
      <>
        <PageHead title="Applications" sub="Une application par site, app mobile ou caisse." />
        <DemoNote>La création d&apos;applications et de clés de test nécessite le backend KUSA (Django). La session de démo ne conserve aucune donnée.</DemoNote>
      </>
    );
  }

  return (
    <>
      <PageHead title="Applications" sub="Créez une application pour chaque site, app mobile ou caisse. Les données et les clés sont isolées par application." />
      <p className="-mt-2 mb-4 font-inter text-[13.5px] leading-[150%] text-slate">Les clés de test permettent d&apos;enregistrer des paiements en attente par API. Aucun opérateur n&apos;est encore appelé : aucun client n&apos;est débité.</p>
      <ApplicationsManager initial={applications} />
    </>
  );
}
