import type { Metadata } from "next";
import Link from "next/link";
import { getDashboard } from "@/lib/dashboard";
import { DemoNote, PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import { DevPanel } from "@/components/dashboard/DevPanel";

export const metadata: Metadata = { title: "Développeurs" };

/** Stable, fake-looking key for the demo (never a real secret). */
function demoKey(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  let out = "";
  for (let i = 0; i < 24; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    out += "abcdefghijkmnpqrstuvwxyz23456789"[(h >>> 0) % 32];
  }
  return out;
}

export default async function DevelopersPage() {
  const { user, data, demo } = await getDashboard();
  if (!demo) {
    return (
      <>
        <PageHead title="Développeurs" sub="Une clé de test distincte pour chaque application." />
        <Panel aria-labelledby="app-keys-heading">
          <PanelHead id="app-keys-heading" title="Clés API par application" sub="Les clés test sont limitées à leur application. Copiez le secret au moment de sa création." />
          <div className="px-5 sm:px-6 pb-5 flex flex-col items-start gap-3">
            <p className="font-inter text-[14px] leading-[155%] text-ink-2">Créez une application pour votre site, votre app mobile ou votre caisse. Ses paiements, liens et transactions resteront séparés des autres applications du compte.</p>
            <Link href="/tableau-de-bord/applications" className="inline-flex items-center h-[44px] px-5 rounded-full bg-brand text-white font-jura font-bold text-[14px]">Gérer les applications et les clés</Link>
          </div>
        </Panel>
        <div className="mt-5"><DemoNote>Les clés présentes dans la documentation publique sont des exemples. Les paiements réels ne sont pas activés dans cet environnement de test.</DemoNote></div>
      </>
    );
  }
  return (
    <>
      <PageHead title="Développeurs" sub="Clés de test, webhook et journal des appels de votre intégration." />
      <DevPanel seed={demoKey(user.email + user.business)} recent={data.txs} now={data.now} />
    </>
  );
}
