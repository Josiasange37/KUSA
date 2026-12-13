import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { CodeWindow } from "@/components/kusa/CodeWindow";
import { SweepLink } from "@/components/kusa/home";
import { InView } from "@/components/kusa/InView";
import { MotifCluster } from "@/components/kusa/Motif";
import { CREATE_PAYMENT, CREATE_PAYMENT_RESPONSE } from "@/lib/dev";
import { getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";

const devFeatures = (tr: Tr) => [
  { title: tr("Sandbox complet", "Full sandbox"), description: tr("Testez sans mouvement d'argent réel.", "Test without moving real money.") },
  { title: tr("Webhooks signés", "Signed webhooks"), description: tr("Statuts reçus automatiquement, HMAC-SHA256.", "Statuses pushed to you, HMAC-SHA256.") },
  { title: tr("Statuts normalisés", "Normalized statuses"), description: tr("pending, success, failed. Partout.", "pending, success, failed. Everywhere.") },
  { title: "cURL, Node.js, PHP, Python", description: tr("Exemples prêts à copier.", "Copy-ready examples.") },
];

function Bullet() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className="flex-none mt-[5px]" aria-hidden="true">
      <polygon points="0,0 0,12 12,12" fill="#DBAE40" />
    </svg>
  );
}

export async function DevSection() {
  const tr = await getTr();
  return (
    <section id="developpeurs" aria-labelledby="dev-h" className="api-band w-full overflow-hidden">
      <InView className="relative w-full">
        {/* The woven motif from the closing CTA, drawn pale for the dark field */}
        <MotifCluster tone="light" steps={9} corner="tl" seed={2} className="absolute top-0 left-0 w-[76px] sm:w-[190px] lg:w-[250px]" />
        <MotifCluster tone="light" steps={6} corner="br" seed={6} className="absolute bottom-0 right-0 w-[70px] sm:w-[130px] lg:w-[160px]" />

        <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-8 xl:px-0 py-24 sm:py-28 lg:py-[128px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] items-center gap-14 lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <h2 id="dev-h" className="font-junge text-[27px] xs:text-[30px] sm:text-[40px] lg:text-[42px] leading-[112%] tracking-[-0.02em] text-[#F3F4F1]">
              <span className="mask-line">
                <span>{tr("Une API pensée pour être", "An API designed to be")}</span>
              </span>
              <span className="mask-line">
                <span style={{ "--i": 1 } as React.CSSProperties}>{tr("intégrée en une après-midi", "integrated in an afternoon")}</span>
              </span>
            </h2>
            <p className="rise font-jura font-bold text-[16px] sm:text-[17px] leading-[155%] text-[#C5D3D1] max-w-[480px]" style={{ "--d": "220ms" } as React.CSSProperties}>
              {tr(
                "REST prévisible, JSON explicite, webhooks signés, sandbox complet. Web ou mobile, la même intégration.",
                "Predictable REST, explicit JSON, signed webhooks, a full sandbox. Web or mobile, the same integration."
              )}
            </p>

            <ul className="rise grid grid-cols-1 xs:grid-cols-2 gap-x-8 gap-y-5 w-full pt-2" style={{ "--d": "320ms" } as React.CSSProperties}>
              {devFeatures(tr).map((f) => (
                <li key={f.title} className="flex gap-3">
                  <Bullet />
                  <span className="flex flex-col gap-1">
                    <span className="font-jura font-bold text-[15px] leading-[140%] text-[#F3F4F1]">{f.title}</span>
                    <span className="font-inter text-[13.5px] leading-[150%] text-[#A9BDBA]">{f.description}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="rise w-full xs:w-auto flex flex-col xs:flex-row gap-3 pt-4" style={{ "--d": "420ms" } as React.CSSProperties}>
              <SweepLink href="/developpeurs" tone="light" solid arrow>
                {tr("Lire la documentation", "Read the docs")}
              </SweepLink>
              <SweepLink href="/inscription" tone="light">
                {tr("Obtenir mes clés de test", "Get my test keys")}
              </SweepLink>
            </div>
          </div>

          <ScrollReveal direction="left" delay={200} distance={30} duration={750} className="relative w-full min-w-0">
            <MotifCluster tone="light" steps={4} corner="tr" seed={0} className="absolute -top-10 -right-6 sm:-right-10 w-[88px] sm:w-[110px]" />
            <div className="relative">
              <CodeWindow title="POST /v1/payments" samples={CREATE_PAYMENT} response={CREATE_PAYMENT_RESPONSE} responseLabel={tr("Réponse 201", "Response 201")} />
            </div>
          </ScrollReveal>
        </div>
      </InView>
    </section>
  );
}
