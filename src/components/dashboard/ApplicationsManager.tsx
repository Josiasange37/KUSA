"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { selectApplication } from "@/app/actions";
import { api } from "@/lib/backend/client";
import { toApiKey, toApplication, type ApplicationWithKeys, type DjangoApiKey, type DjangoApplication } from "@/lib/backend/types";

type IssuedKey = { appName: string; prefix: string; secret: string };

const ERRORS: Record<string, string> = {
  application_name_conflict: "Une application porte déjà ce nom. Choisissez-en un autre.",
  validation_error: "Vérifiez le nom (2 à 80 caractères) et la description (240 caractères maximum).",
  forbidden: "Votre rôle ne permet pas de créer des applications.",
  rate_limited: "Trop de tentatives. Patientez une minute puis réessayez.",
};

const PLATFORMS = [
  ["website", "Site web"],
  ["mobile", "Application mobile"],
  ["pos", "Caisse / POS"],
  ["other", "Autre"],
] as const;

export function ApplicationsManager({ initial }: { initial: ApplicationWithKeys[] }) {
  const router = useRouter();
  const [applications, setApplications] = useState(initial);
  const [creating, setCreating] = useState(initial.length === 0);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number][0]>("website");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [issuedKey, setIssuedKey] = useState<IssuedKey | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => setApplications(initial), [initial]);

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const result = await api<{ data: { application: DjangoApplication; api_key: DjangoApiKey & { secret: string } } }>("/applications", {
        method: "POST",
        body: { name, description, platform },
      });
      if (!result.ok) {
        setError(ERRORS[result.error.code] ?? "L'application n'a pas pu être créée. Réessayez dans un instant.");
        return;
      }

      const application = toApplication(result.data.data.application);
      const key = result.data.data.api_key;
      setApplications((items) => [{ ...application, apiKeys: [toApiKey(key)] }, ...items]);
      setIssuedKey({ appName: application.name, prefix: key.key_prefix, secret: key.secret });
      // Make the new application the one the dashboard shows.
      const selection = new FormData();
      selection.set("applicationId", application.id);
      await selectApplication(selection);
      setName("");
      setDescription("");
      setPlatform("website");
      setCreating(false);
      router.refresh();
    } catch {
      setError("L'application n'a pas pu être créée. Vérifiez votre connexion puis réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const copyKey = async () => {
    if (!issuedKey) return;
    try {
      await navigator.clipboard.writeText(issuedKey.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("La copie automatique a échoué. Sélectionnez la clé et copiez-la manuellement.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {error && <p role="alert" className="rounded-[12px] bg-err-bg border border-err-line px-4 py-3 font-inter text-[14px] text-err-ink">{error}</p>}

      {issuedKey && (
        <section className="rounded-[18px] border border-gold bg-[#DBAE40]/10 p-5 sm:p-6 flex flex-col gap-3" role="status" aria-labelledby="issued-key-heading">
          <div>
            <h2 id="issued-key-heading" className="font-roboto font-bold text-[17px] text-forest">Clé de test pour {issuedKey.appName}</h2>
            <p className="mt-1 font-inter text-[14px] leading-[150%] text-ink-2">Copiez cette clé maintenant. KUSA ne pourra plus afficher sa valeur complète après avoir quitté cette page.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-[10px] bg-surface px-3 py-3 font-mono text-[13px] text-forest">{issuedKey.secret}</code>
            <button type="button" onClick={() => void copyKey()} className="h-[44px] px-4 rounded-[10px] bg-brand text-white font-jura font-bold text-[14px]">
              {copied ? "Copiée" : "Copier la clé"}
            </button>
          </div>
          <p className="font-inter text-[12.5px] text-slate">Préfixe affichable : <code>{issuedKey.prefix}</code> · Cette clé ne peut utiliser que l’environnement de test.</p>
        </section>
      )}

      {!creating ? (
        <button type="button" onClick={() => { setError(null); setCreating(true); }} className="self-start inline-flex items-center gap-2 h-[48px] px-5 rounded-full bg-brand text-white font-jura font-bold text-[15px] shadow-md hover:brightness-110 transition-all">
          <span aria-hidden="true" className="text-[20px] leading-none">+</span> Créer une application
        </button>
      ) : (
        <form onSubmit={create} className="rounded-[18px] bg-surface border border-line p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="new-app-heading">
          <div>
            <h2 id="new-app-heading" className="font-roboto font-bold text-[17px] text-forest">Nouvelle application</h2>
            <p className="font-inter text-[13.5px] text-slate mt-1">Chaque application possède ses clés, ses liens et ses transactions.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="kfield">
              <label htmlFor="app-name">Nom</label>
              <input id="app-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required placeholder="Boutique en ligne" />
            </div>
            <div className="kfield">
              <label htmlFor="app-platform">Type d’application</label>
              <select id="app-platform" value={platform} onChange={(event) => setPlatform(event.target.value as typeof platform)}>
                {PLATFORMS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="kfield sm:col-span-2">
              <label htmlFor="app-description">Description <span className="font-semibold text-slate">(facultatif)</span></label>
              <input id="app-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} placeholder="Paiements sur le site marchand" />
            </div>
          </div>
          <div className="flex flex-col-reverse sm:flex-row gap-2.5">
            {applications.length > 0 && <button type="button" onClick={() => setCreating(false)} className="h-[46px] px-5 rounded-full border border-line-2 font-jura font-bold text-[14px] text-forest">Annuler</button>}
            <button type="submit" disabled={saving} className="h-[46px] px-6 rounded-full bg-brand text-white font-jura font-bold text-[14px] disabled:opacity-70">{saving ? "Création…" : "Créer l'application et sa clé de test"}</button>
          </div>
        </form>
      )}

      {applications.length === 0 ? (
        !creating && <p className="font-inter text-[14px] text-slate">Aucune application créée pour le moment.</p>
      ) : (
        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {applications.map((application) => (
            <li key={application.id} className="rounded-[18px] bg-surface border border-line p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-roboto font-bold text-[17px] text-forest truncate">{application.name}</h2>
                  <p className="font-inter text-[13px] text-slate">{PLATFORMS.find(([value]) => value === application.platform)?.[1] ?? "Autre"} · créée le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Africa/Douala" }).format(new Date(application.createdAt))}</p>
                </div>
                <span className="flex-none rounded-full bg-wait-bg px-2.5 py-1 font-jura font-bold text-[11.5px] text-wait">Test</span>
              </div>
              {application.description && <p className="font-inter text-[13.5px] text-ink-2">{application.description}</p>}
              <div className="border-t border-line pt-3 flex flex-col gap-2">
                <p className="font-jura font-bold text-[13px] text-slate">Clé API</p>
                {application.apiKeys.map((key) => (
                  <div key={key.id} className="flex items-center justify-between gap-3 rounded-[10px] bg-surface-2 px-3 py-2.5">
                    <span className="min-w-0">
                      <code className="block truncate font-mono text-[12.5px] text-forest">{key.prefix}••••••••</code>
                      <span className="block font-inter text-[11.5px] text-slate">{key.revokedAt ? "Révoquée" : "Test · secret affiché une fois"}</span>
                    </span>
                    <span className={`flex-none w-2 h-2 rounded-full ${key.revokedAt ? "bg-line-2" : "bg-ok"}`} aria-label={key.revokedAt ? "Clé révoquée" : "Clé active"} />
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
