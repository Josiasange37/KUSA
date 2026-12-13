import type { Metadata } from "next";
import Link from "next/link";
import { DemoNote, PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import { PlatformIcon, createdOn, platformLabel } from "@/components/dashboard/platform";
import { getDashboard } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Application" };

/* The application this dashboard manages: its details and its API keys.
   Creating or switching applications happens on /mes-applications. */
export default async function ApplicationPage() {
  const { activeApplication: app, demo } = await getDashboard();
  if (demo || !app) {
    return (
      <>
        <PageHead title="Application" sub="Une application par site, app mobile ou caisse." />
        <DemoNote>La création d&apos;applications et de clés de test nécessite le backend KUSA (Django). La session de démo ne conserve aucune donnée.</DemoNote>
      </>
    );
  }

  return (
    <>
      <PageHead
        title={app.name}
        sub={`${platformLabel(app.platform)} · créée le ${createdOn(app.createdAt)}`}
        actions={
          <Link href="/mes-applications" className="inline-flex items-center h-[44px] px-5 rounded-full bg-surface border border-line-2 font-jura font-bold text-[14px] text-forest hover:bg-surface-2 transition-colors">
            Changer d&apos;application
          </Link>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-5">
        <Panel aria-labelledby="app-details-h">
          <PanelHead id="app-details-h" title="Détails" />
          <div className="px-5 sm:px-6 pb-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="flex-none w-12 h-12 rounded-[14px] bg-mint text-forest flex items-center justify-center">
                <PlatformIcon platform={app.platform} size={22} />
              </span>
              <div className="min-w-0">
                <p className="font-roboto font-bold text-[16px] text-forest truncate">{app.name}</p>
                <p className="font-jura font-semibold text-[13px] text-slate">{platformLabel(app.platform)}</p>
              </div>
            </div>
            {app.description && <p className="font-inter text-[14px] leading-[155%] text-ink-2">{app.description}</p>}
            <p className="font-inter text-[13.5px] leading-[155%] text-slate">
              Les liens, transactions et reversements affichés dans ce tableau de bord appartiennent uniquement à cette application.
            </p>
          </div>
        </Panel>

        <Panel aria-labelledby="app-keys-h">
          <PanelHead id="app-keys-h" title="Clés API" sub="Le secret complet n'est affiché qu'une fois, à la création de l'application." />
          <ul className="px-5 sm:px-6 pb-6 flex flex-col gap-2">
            {app.apiKeys.length === 0 && <li className="font-inter text-[14px] text-slate">Aucune clé pour cette application.</li>}
            {app.apiKeys.map((key) => (
              <li key={key.id} className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-2 px-4 py-3">
                <span className="min-w-0">
                  <code className="block truncate font-mono text-[13px] text-forest">{key.prefix}••••••••</code>
                  <span className="block font-inter text-[12px] text-slate">
                    {key.revokedAt ? "Révoquée" : key.environment === "live" ? "Production" : "Test"} · créée le {createdOn(key.createdAt)}
                  </span>
                </span>
                <span className={`flex-none w-2 h-2 rounded-full ${key.revokedAt ? "bg-line-2" : "bg-ok"}`} aria-label={key.revokedAt ? "Clé révoquée" : "Clé active"} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <p className="mt-5 font-inter text-[13.5px] leading-[150%] text-slate">
        Les clés de test permettent d&apos;enregistrer des paiements en attente par API. Aucun opérateur n&apos;est encore appelé : aucun client n&apos;est débité.
      </p>
    </>
  );
}
