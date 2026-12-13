"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { openApplication } from "@/app/actions";
import { api } from "@/lib/backend/client";
import { toApplication, type ApplicationWithKeys, type DjangoApiKey, type DjangoApplication } from "@/lib/backend/types";
import { PLATFORMS, PlatformIcon, createdOn, platformLabel, type Platform } from "@/components/dashboard/platform";

/* /mes-applications: after every sign-in the merchant opens one application,
   or creates the first one. The dashboard then manages only that application. */

type Created = { application: ApplicationWithKeys; prefix: string; secret: string };

const ERRORS: Record<string, string> = {
  application_name_conflict: "Une application porte déjà ce nom. Choisissez-en un autre.",
  validation_error: "Vérifiez le nom (2 à 80 caractères) et la description (240 caractères maximum).",
  forbidden: "Votre rôle ne permet pas de créer des applications.",
  rate_limited: "Trop de tentatives. Patientez une minute puis réessayez.",
};

const STATUS_LABEL = { suspended: "Suspendue", archived: "Archivée" } as const;

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-current border-r-transparent animate-spin" />;
}

/** One row that opens an application. A real form, so it works before hydration. */
function OpenRow({ application, suite }: { application: ApplicationWithKeys; suite: string }) {
  const [pending, setPending] = useState(false);
  const usable = application.status === "active";
  const body = (
    <>
      <span className={`flex-none w-12 h-12 rounded-[14px] flex items-center justify-center ${usable ? "bg-mint text-forest" : "bg-surface-2 text-slate"}`}>
        <PlatformIcon platform={application.platform} size={22} />
      </span>
      <span className="min-w-0 flex-1 flex flex-col gap-0.5 text-left">
        <span className="font-roboto font-bold text-[17px] leading-tight text-forest truncate">{application.name}</span>
        <span className="font-jura font-semibold text-[13px] text-slate truncate">
          {platformLabel(application.platform)}
          <span className="hidden sm:inline"> · créée le {createdOn(application.createdAt)}</span>
        </span>
      </span>
      {usable ? (
        <span className="flex-none w-10 h-10 rounded-full flex items-center justify-center text-forest bg-cream transition-[background-color,color,transform] duration-200 group-hover:bg-forest group-hover:text-cream group-hover:translate-x-0.5">
          {pending ? <Spinner /> : <Arrow />}
        </span>
      ) : (
        <span className="flex-none rounded-full bg-surface-2 px-2.5 py-1 font-jura font-bold text-[12px] text-slate">
          {STATUS_LABEL[application.status as keyof typeof STATUS_LABEL]}
        </span>
      )}
    </>
  );

  if (!usable) {
    return <div className="flex items-center gap-4 rounded-[18px] bg-surface p-4 sm:p-5 opacity-70">{body}</div>;
  }
  return (
    <form action={openApplication} onSubmit={() => setPending(true)}>
      <input type="hidden" name="applicationId" value={application.id} />
      <input type="hidden" name="suite" value={suite} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Gérer ${application.name}`}
        className="group w-full flex items-center gap-4 rounded-[18px] bg-surface p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,62,51,0.06)] transition-[box-shadow,transform] duration-200 hover:shadow-[0_14px_34px_-18px_rgba(11,62,51,0.45)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        {body}
      </button>
    </form>
  );
}

const LETTERS = ["A", "B", "C", "D"];
const STEP_COUNT = 3;
const qCls = "font-junge text-[30px] sm:text-[40px] xl:text-[44px] leading-[112%] tracking-[-0.02em] text-forest outline-none";
const kbdCls = "font-mono text-[12px] px-1.5 py-0.5 rounded-[5px] bg-surface border border-line-2 text-forest";

/** Typeform-style creation: one question per screen, keyboard first. */
function CreateFlow({ firstName, first, onCreated, onCancel }: { firstName: string; first: boolean; onCreated: (c: Created) => void; onCancel?: () => void }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);

  const go = useCallback((to: number) => {
    setError(null);
    setStep((from) => {
      setDir(to >= from ? "fwd" : "back");
      return to;
    });
  }, []);

  // Each new question takes focus: the field if there is one, else the question.
  useEffect(() => {
    (fieldRef.current ?? headRef.current)?.focus({ preventScroll: true });
  }, [step]);

  const choose = useCallback(
    (value: Platform) => {
      setPlatform(value);
      window.setTimeout(() => go(1), 260);
    },
    [go],
  );

  // A–D picks a platform on the first question.
  useEffect(() => {
    if (step !== 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = LETTERS.indexOf(e.key.toUpperCase());
      if (i >= 0) {
        e.preventDefault();
        choose(PLATFORMS[i].value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, choose]);

  const create = async (withDescription: boolean) => {
    if (saving || !platform) return;
    setSaving(true);
    setError(null);
    try {
      const result = await api<{ data: { application: DjangoApplication; api_key: DjangoApiKey & { secret: string } } }>("/applications", {
        method: "POST",
        body: { name: name.trim(), description: withDescription ? description.trim() : "", platform },
      });
      if (!result.ok) {
        const message = ERRORS[result.error.code] ?? "L'application n'a pas pu être créée. Réessayez dans un instant.";
        if (result.error.code === "application_name_conflict") {
          go(1);
          window.setTimeout(() => setError(message), 0);
        } else setError(message);
        return;
      }
      const { application, api_key } = result.data.data;
      onCreated({ application: toApplication({ ...application, api_keys: [api_key] }), prefix: api_key.key_prefix, secret: api_key.secret });
    } catch {
      setError("L'application n'a pas pu être créée. Vérifiez votre connexion puis réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === 0) {
      if (platform) go(1);
      else setError("Choisissez où vous allez encaisser.");
      return;
    }
    if (step === 1) {
      if (name.trim().length < 2) setError("Donnez un nom d’au moins 2 caractères.");
      else go(2);
      return;
    }
    void create(true);
  };

  const questions = [
    { q: first ? `Bienvenue, ${firstName}. Où allez-vous encaisser ?` : "Où allez-vous encaisser ?", help: "Vous pourrez en ajouter d’autres plus tard." },
    { q: "Comment s’appelle cette application ?", help: "" },
    { q: `Une description pour ${name.trim() || "cette application"} ?`, help: "Facultatif." },
  ];
  const errId = "create-app-error";

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-[620px] flex flex-col gap-8">
      {/* Progress and the way out */}
      <div className="flex items-center gap-4">
        <div
          className="flex-1 h-[4px] rounded-full bg-forest/10 overflow-hidden"
          role="progressbar"
          aria-label="Progression"
          aria-valuemin={1}
          aria-valuemax={STEP_COUNT}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full w-full origin-left rounded-full bg-gold transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `scaleX(${(step + 1) / STEP_COUNT})` }}
          />
        </div>
        {onCancel && (
          <button type="button" onClick={onCancel} className="flex-none h-[36px] px-3 rounded-full font-jura font-bold text-[13.5px] text-slate hover:text-forest hover:bg-surface transition-colors">
            Annuler
          </button>
        )}
      </div>

      <div key={step} className={`flex flex-col gap-5 ${dir === "fwd" ? "step-in" : "step-back"}`}>
        <h1 ref={headRef} tabIndex={-1} className={qCls}>
          {questions[step].q}
        </h1>
        {questions[step].help && (
          <p id={`help-${step}`} className="-mt-1 font-jura font-bold text-[15.5px] leading-[155%] text-slate">
            {questions[step].help}
          </p>
        )}

        <div className="pt-2">
          {step === 0 && (
            <div role="radiogroup" aria-label="Où allez-vous encaisser ?" aria-describedby={error ? errId : "help-0"} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PLATFORMS.map((p, i) => {
                const on = platform === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => choose(p.value)}
                    className={`group flex items-center gap-3 min-h-[64px] px-3 py-2.5 rounded-[14px] border-2 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] ${
                      on ? "border-gold bg-[#DBAE40]/12" : "border-line-2 bg-surface hover:border-forest/30"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-7 h-7 flex-none rounded-[6px] flex items-center justify-center font-mono text-[12px] border transition-colors ${
                        on ? "bg-gold border-gold text-on-gold" : "border-line-2 text-slate group-hover:text-forest"
                      }`}
                    >
                      {LETTERS[i]}
                    </span>
                    <span className="flex-none w-9 h-9 rounded-[10px] bg-mint text-forest flex items-center justify-center">
                      <PlatformIcon platform={p.value} size={18} />
                    </span>
                    <span className="min-w-0 flex flex-col">
                      <span className="font-jura font-bold text-[16px] leading-tight text-forest">{p.label}</span>
                      <span className="font-inter text-[12.5px] leading-snug text-slate">{p.hint}</span>
                    </span>
                    {on && (
                      <svg className="ml-auto flex-none pop" width="16" height="12" viewBox="0 0 9 7" fill="none" aria-hidden="true">
                        <path d="M1 3.5L3.33333 5.5L8 1" stroke="var(--color-gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <input
              ref={fieldRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              maxLength={80}
              autoComplete="off"
              placeholder="Ex. Boutique Akwa"
              aria-label="Nom de l’application"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errId : undefined}
              className="tf-input"
            />
          )}

          {step === 2 && (
            <input
              ref={fieldRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={240}
              autoComplete="off"
              placeholder="Ex. Paiements du site marchand"
              aria-label="Description (facultatif)"
              aria-describedby={error ? errId : "help-2"}
              className="tf-input"
            />
          )}

          {error && (
            <p id={errId} role="alert" className="mt-3 inline-flex items-center gap-2 rounded-[8px] bg-err-bg px-3 py-1.5 font-inter text-[14px] text-err-ink">
              <span aria-hidden="true">!</span>
              {error}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 pt-2 flex-wrap">
          {step === 1 && (
            <button type="submit" className="group inline-flex items-center gap-2 h-[50px] px-7 rounded-full bg-brand text-white font-jura font-bold text-[16px] shadow-md transition-[filter,transform] hover:brightness-110 active:scale-95">
              OK
              <svg width="14" height="11" viewBox="0 0 9 7" fill="none" aria-hidden="true">
                <path d="M1 3.5L3.33333 5.5L8 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          {step === 2 && (
            <>
              <button
                type="submit"
                disabled={saving}
                className="group inline-flex items-center gap-2.5 h-[54px] px-8 rounded-full bg-brand text-white font-jura font-bold text-[16px] shadow-md transition-[filter,transform] hover:brightness-110 active:scale-95 disabled:opacity-70 disabled:cursor-wait"
              >
                {saving ? (
                  <>
                    <Spinner /> Création…
                  </>
                ) : (
                  <>
                    Créer l’application
                    <Arrow />
                  </>
                )}
              </button>
              {!description.trim() && (
                <button type="button" onClick={() => void create(false)} disabled={saving} className="h-[50px] px-3 font-jura font-bold text-[15px] text-forest underline underline-offset-4 decoration-gold disabled:opacity-60">
                  Passer
                </button>
              )}
            </>
          )}
          {step > 0 && (
            <span className="hidden sm:inline font-jura font-bold text-[13px] text-slate">
              appuyez sur <kbd className={kbdCls}>Entrée ↵</kbd>
            </span>
          )}
          {step === 0 && (
            <span className="hidden sm:inline font-jura font-bold text-[13px] text-slate">
              ou appuyez sur une lettre <kbd className={kbdCls}>A–D</kbd>
            </span>
          )}
          {step > 0 && (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="group inline-flex items-center gap-1.5 h-[50px] px-2 font-jura font-bold text-[15px] text-slate hover:text-forest transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
                <path d="M13 8H3M3 8l4-4M3 8l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Retour
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/** Shown once after creation: the test secret, then the way into the dashboard. */
function CreatedPanel({ created, suite }: { created: Created; suite: string }) {
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const [pending, setPending] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created.secret);
      setCopied("ok");
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied("fail");
    }
  };
  return (
    <section aria-labelledby="created-h" className="flex flex-col gap-5 step-in" role="status">
      <div className="flex flex-col items-start gap-4">
        <span className="pop flex-none w-11 h-11 rounded-full bg-[#1F8A5B] flex items-center justify-center">
          <svg width="20" height="16" viewBox="0 0 9 7" fill="none" aria-hidden="true">
            <path d="M1 3.5L3.33333 5.5L8 1" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <h1 id="created-h" className={qCls}>{created.application.name} est prête.</h1>
          <p className="mt-1 font-inter text-[14px] leading-[150%] text-ink-2">
            Voici sa clé de test. Copiez-la maintenant : KUSA ne pourra plus afficher sa valeur complète.
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <code className="min-w-0 flex-1 overflow-x-auto rounded-[12px] bg-surface px-3.5 py-3 font-mono text-[13px] text-forest">{created.secret}</code>
        <button type="button" onClick={() => void copy()} className="h-[46px] px-5 rounded-[12px] bg-mint text-forest font-jura font-bold text-[14px] transition-transform active:scale-[0.97]">
          {copied === "ok" ? "Copiée" : "Copier la clé"}
        </button>
      </div>
      {copied === "fail" && (
        <p role="alert" className="font-inter text-[13px] text-err-ink">La copie automatique a échoué. Sélectionnez la clé et copiez-la manuellement.</p>
      )}
      <p className="font-inter text-[12.5px] text-slate">
        Préfixe affichable : <code>{created.prefix}</code> · environnement de test uniquement.
      </p>
      <form action={openApplication} onSubmit={() => setPending(true)}>
        <input type="hidden" name="applicationId" value={created.application.id} />
        <input type="hidden" name="suite" value={suite} />
        <button
          type="submit"
          disabled={pending}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-[50px] px-6 rounded-full bg-brand text-white font-jura font-bold text-[15px] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
        >
          {pending ? <Spinner /> : null}
          Ouvrir le tableau de bord
          {!pending && <Arrow />}
        </button>
      </form>
    </section>
  );
}

export function ApplicationPicker({ applications, suite, firstName }: { applications: ApplicationWithKeys[]; suite: string; firstName: string }) {
  const first = applications.length === 0;
  const [creating, setCreating] = useState(first);
  const [created, setCreated] = useState<Created | null>(null);

  if (created) {
    return (
      <div className="w-full max-w-[620px]">
        <CreatedPanel created={created} suite={suite} />
      </div>
    );
  }
  if (creating) {
    return <CreateFlow firstName={firstName} first={first} onCreated={setCreated} onCancel={first ? undefined : () => setCreating(false)} />;
  }

  return (
    <div className="w-full max-w-[560px] flex flex-col gap-7 step-in">
      <div className="flex flex-col gap-3">
        <h1 className={qCls}>Quelle application voulez-vous gérer ?</h1>
        <p className="font-jura font-bold text-[15.5px] leading-[155%] text-slate">
          Bonjour, {firstName}.
        </p>
      </div>
      <ul className="flex flex-col gap-2.5" aria-label="Vos applications">
        {applications.map((application) => (
          <li key={application.id}>
            <OpenRow application={application} suite={suite} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="flex items-center gap-4 rounded-[18px] p-4 sm:p-5 border-2 border-dashed border-line-2 text-forest transition-colors hover:bg-surface hover:border-forest/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <span className="flex-none w-12 h-12 rounded-[14px] bg-gold text-on-gold flex items-center justify-center text-[24px] leading-none" aria-hidden="true">
          +
        </span>
        <span className="flex flex-col gap-0.5 text-left">
          <span className="font-roboto font-bold text-[16px]">Nouvelle application</span>
          <span className="font-jura font-semibold text-[13px] text-slate">Site, app mobile ou caisse</span>
        </span>
      </button>
    </div>
  );
}
