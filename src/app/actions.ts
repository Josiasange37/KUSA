"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { endDemoSession, getRememberedProfile, isDemoAuthAllowed, nameFromEmail, startDemoSession } from "@/lib/demo-session";
import { BUSINESS_TYPES, CONTACT_EMAIL, CONTACT_SUBJECTS } from "@/lib/content";
import { ACTIVE_APPLICATION_COOKIE, APPLICATION_PICKER, activeApplicationCookieOptions, dashboardDestination } from "@/lib/application-session";
import { django, isBackendConfigured, SESSION_COOKIE, type ApiResult } from "@/lib/backend/django";
import type { DjangoApplication } from "@/lib/backend/types";
import { getLang, getTr } from "@/lib/i18n-server";
import type { Tr } from "@/lib/i18n";

export type FormState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

type Failure = Extract<ApiResult<unknown>, { ok: false }>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function raw(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

function passwordOk(p: string) {
  return p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
}

function authConfigurationError(tr: Tr): FormState {
  return {
    error: tr(
      "La connexion sécurisée n'est pas encore configurée. Contactez l'équipe KUSA.",
      "Secure sign-in is not set up yet. Contact the KUSA team.",
    ),
  };
}

/** Message for failures that are not about a specific field. */
function backendError(result: Failure, tr: Tr, fallback: [string, string]) {
  if (result.error.code === "rate_limited")
    return tr("Trop de tentatives. Patientez une minute puis réessayez.", "Too many attempts. Wait a minute, then try again.");
  if (result.status === 503)
    return tr("Le service KUSA est momentanément indisponible. Réessayez dans un instant.", "The KUSA service is briefly unavailable. Try again in a moment.");
  return tr(...fallback);
}

/** Django's validation messages for one field, joined into one sentence. */
function detailFor(result: Failure, field: string) {
  const messages = (result.error.details ?? []).filter((d) => d.field === field).map((d) => d.message);
  return messages.length ? messages.join(" ") : undefined;
}

/* ───────────── Inscription ───────────── */
export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = {
    fullName: str(fd, "fullName"),
    business: str(fd, "business"),
    businessType: str(fd, "businessType"),
    phone: str(fd, "phone"),
    email: str(fd, "email").toLowerCase(),
  };
  const password = raw(fd, "password");
  const tr = await getTr();

  const fieldErrors: Record<string, string> = {};
  if (values.fullName.length < 2) fieldErrors.fullName = tr("Indiquez votre nom.", "Enter your name.");
  if (values.business.length < 2) fieldErrors.business = tr("Indiquez le nom de votre activité.", "Enter your business name.");
  if (!BUSINESS_TYPES.includes(values.businessType))
    fieldErrors.businessType = tr("Choisissez votre type d'activité.", "Choose your type of business.");
  if (values.phone.replace(/\D/g, "").length < 8)
    fieldErrors.phone = tr("Indiquez un numéro de téléphone valide.", "Enter a valid phone number.");
  if (!EMAIL_RE.test(values.email))
    fieldErrors.email = tr(
      "Indiquez une adresse email valide, par exemple nom@entreprise.cm.",
      "Enter a valid email address, for example name@company.cm.",
    );
  if (!passwordOk(password))
    fieldErrors.password = tr(
      "Au moins 8 caractères, avec au moins une lettre et un chiffre.",
      "At least 8 characters, with at least one letter and one number.",
    );
  if (fd.get("terms") !== "on")
    fieldErrors.terms = tr("Acceptez les conditions pour créer votre compte.", "Accept the terms to create your account.");
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  if (isBackendConfigured()) {
    const result = await django("/auth/register", {
      method: "POST",
      persistCookies: true,
      body: {
        email: values.email,
        password,
        full_name: values.fullName,
        business_name: values.business,
        business_type: values.businessType,
        phone: `+237${values.phone.replace(/\D/g, "")}`,
        lang: await getLang(),
      },
    });
    if (!result.ok) {
      if (result.error.code === "email_already_registered") {
        return {
          fieldErrors: {
            email: tr(
              "Un compte existe déjà avec cet email. Connectez-vous ou choisissez « Mot de passe oublié ».",
              "An account already exists with this email. Sign in, or choose “Forgot your password”.",
            ),
          },
          values,
        };
      }
      if (result.error.code === "validation_error") {
        const errors: Record<string, string> = {};
        const passwordDetail = detailFor(result, "password");
        if (passwordDetail) errors.password = passwordDetail;
        if (detailFor(result, "email")) errors.email = tr("Indiquez une adresse email valide.", "Enter a valid email address.");
        if (detailFor(result, "full_name")) errors.fullName = tr("Indiquez votre nom.", "Enter your name.");
        if (detailFor(result, "business_name")) errors.business = tr("Indiquez le nom de votre activité.", "Enter your business name.");
        if (Object.keys(errors).length) return { fieldErrors: errors, values };
      }
      return {
        error: backendError(result, tr, [
          "La création du compte a échoué. Vérifiez les informations et réessayez.",
          "We could not create the account. Check your details and try again.",
        ]),
        values,
      };
    }
    // A new merchant starts by creating the application the dashboard will manage.
    (await cookies()).delete(ACTIVE_APPLICATION_COOKIE);
    redirect(`${APPLICATION_PICKER}?suite=${encodeURIComponent("/tableau-de-bord?bienvenue=1")}`);
  }

  if (!isDemoAuthAllowed()) return authConfigurationError(tr);

  await startDemoSession({
    name: values.fullName,
    business: values.business,
    type: values.businessType,
    email: values.email,
    phone: values.phone,
    createdAt: new Date().toISOString(),
  });
  redirect("/tableau-de-bord?bienvenue=1");
}

/* ───────────── Connexion ───────────── */
export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = raw(fd, "password");
  const next = str(fd, "suite");
  const tr = await getTr();
  const destination = dashboardDestination(next);

  const fieldErrors: Record<string, string> = {};
  if (!EMAIL_RE.test(email)) fieldErrors.email = tr("Indiquez l'adresse email de votre compte.", "Enter your account email address.");
  if (!password) fieldErrors.password = tr("Indiquez votre mot de passe.", "Enter your password.");
  if (Object.keys(fieldErrors).length) return { fieldErrors, values: { email } };

  if (isBackendConfigured()) {
    const result = await django("/auth/login", { method: "POST", persistCookies: true, body: { email, password } });
    if (!result.ok) {
      if (result.error.code === "invalid_credentials")
        return { error: tr("Email ou mot de passe incorrect.", "Incorrect email or password."), values: { email } };
      return { error: backendError(result, tr, ["La connexion a échoué. Réessayez.", "Sign-in failed. Try again."]), values: { email } };
    }
    // Every sign-in starts by choosing the application to manage.
    (await cookies()).delete(ACTIVE_APPLICATION_COOKIE);
    redirect(`${APPLICATION_PICKER}?suite=${encodeURIComponent(destination)}`);
  }

  if (!isDemoAuthAllowed()) return authConfigurationError(tr);

  // Reuse what the merchant entered at sign-up on this device, if any
  const known = await getRememberedProfile();
  await startDemoSession(
    known && known.email === email
      ? known
      : {
          name: nameFromEmail(email),
          business: "Votre activité",
          type: "Boutique",
          email,
          phone: "",
          createdAt: new Date().toISOString(),
        }
  );
  redirect(destination);
}

/* ───────────── Réinitialisation du mot de passe ───────────── */
export async function requestReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const tr = await getTr();
  if (!EMAIL_RE.test(email))
    return { fieldErrors: { email: tr("Indiquez l'adresse email de votre compte.", "Enter your account email address.") }, values: { email } };

  if (isBackendConfigured()) {
    const result = await django("/auth/password-reset", { method: "POST", body: { email, lang: await getLang() } });
    if (!result.ok) {
      return {
        error: backendError(result, tr, ["La demande n'a pas pu être envoyée. Réessayez.", "We could not send the request. Try again."]),
        values: { email },
      };
    }
    return {
      ok: true,
      message: tr(
        "Si cette adresse correspond à un compte, un lien de réinitialisation vient d'être envoyé.",
        "If this address matches an account, a reset link has just been sent.",
      ),
    };
  }

  if (!isDemoAuthAllowed()) return authConfigurationError(tr);
  return {
    ok: true,
    message: tr(
      `Démo : dans la version finale, un lien pour choisir un nouveau mot de passe sera envoyé à ${email}.`,
      `Demo: in the final version, a link to choose a new password will be sent to ${email}.`,
    ),
  };
}

export async function updatePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const password = raw(fd, "password");
  const uid = str(fd, "uid");
  const token = str(fd, "token");
  const tr = await getTr();
  const expired = tr(
    "Ce lien de réinitialisation n'est plus valide. Demandez-en un nouveau.",
    "This reset link is no longer valid. Request a new one.",
  );
  if (!passwordOk(password))
    return {
      fieldErrors: {
        password: tr(
          "Au moins 8 caractères, avec au moins une lettre et un chiffre.",
          "At least 8 characters, with at least one letter and one number.",
        ),
      },
    };

  if (isBackendConfigured()) {
    if (!uid || !token) return { error: expired };
    const result = await django("/auth/password-reset/confirm", { method: "POST", body: { uid, token, password } });
    if (!result.ok) {
      if (result.error.code === "invalid_reset_link") return { error: expired };
      const detail = detailFor(result, "password");
      if (detail) return { fieldErrors: { password: detail } };
      return {
        error: backendError(result, tr, ["Le mot de passe n'a pas pu être modifié. Réessayez.", "We could not change the password. Try again."]),
      };
    }
    return {
      ok: true,
      message: tr(
        "Votre mot de passe est modifié. Vous pouvez vous connecter avec votre nouveau mot de passe.",
        "Your password has been changed. You can now sign in with your new password.",
      ),
    };
  }

  if (!isDemoAuthAllowed()) return authConfigurationError(tr);
  return { ok: true, message: tr("Mot de passe mis à jour (démo).", "Password updated (demo).") };
}

/* ───────────── Déconnexion ───────────── */
export async function signOut() {
  if (isBackendConfigured()) {
    await django("/auth/logout", { method: "POST", persistCookies: true });
    const jar = await cookies();
    jar.delete(SESSION_COOKIE);
    jar.delete(ACTIVE_APPLICATION_COOKIE);
  }
  await endDemoSession();
  redirect("/connexion");
}

/** Opens an application in the dashboard. Called from /mes-applications. */
export async function openApplication(fd: FormData) {
  const destination = dashboardDestination(str(fd, "suite"));
  if (!isBackendConfigured()) redirect(destination);
  const applicationId = str(fd, "applicationId");
  if (!/^[0-9a-f-]{36}$/i.test(applicationId)) redirect(APPLICATION_PICKER);
  const result = await django<{ data: DjangoApplication[] }>("/applications");
  if (!result.ok) {
    if (result.status === 401 || result.status === 403) redirect("/connexion");
    redirect(APPLICATION_PICKER);
  }
  if (!result.data.data.some((app) => app.id === applicationId && app.status === "active")) redirect(APPLICATION_PICKER);
  (await cookies()).set(ACTIVE_APPLICATION_COOKIE, applicationId, activeApplicationCookieOptions);
  revalidatePath("/tableau-de-bord", "layout");
  redirect(destination);
}

/* ───────────── Vérification de l'email (espace marchand, en français) ───────────── */
export type ResendState = { status?: "sent" | "limited" | "verified" | "error" };

export async function resendVerificationEmail(): Promise<ResendState> {
  if (!isBackendConfigured()) return { status: "error" };
  const result = await django<{ data: { sent: boolean; already_verified: boolean } }>("/auth/email/resend", {
    method: "POST",
    persistCookies: true,
  });
  if (!result.ok) {
    if (result.status === 401) redirect("/connexion?suite=/tableau-de-bord");
    return { status: result.error.code === "rate_limited" ? "limited" : "error" };
  }
  if (result.data.data.already_verified) {
    revalidatePath("/tableau-de-bord", "layout");
    return { status: "verified" };
  }
  return { status: "sent" };
}

/* ───────────── Contacter le service ───────────── */
export async function sendContact(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = {
    name: str(fd, "name"),
    company: str(fd, "company"),
    businessType: str(fd, "businessType"),
    email: str(fd, "email").toLowerCase(),
    phone: str(fd, "phone"),
    subject: str(fd, "subject"),
    message: str(fd, "message"),
  };
  const tr = await getTr();

  // Champ piège anti-robots : s'il est rempli, on répond « envoyé » sans rien faire.
  if (str(fd, "website")) return { ok: true, message: tr("Merci, votre message a bien été envoyé.", "Thank you, your message has been sent.") };

  const fieldErrors: Record<string, string> = {};
  if (values.name.length < 2) fieldErrors.name = tr("Indiquez votre nom.", "Enter your name.");
  if (!EMAIL_RE.test(values.email))
    fieldErrors.email = tr("Indiquez une adresse email valide pour recevoir la réponse.", "Enter a valid email address to receive our reply.");
  if (!CONTACT_SUBJECTS.includes(values.subject))
    fieldErrors.subject = tr("Choisissez l'objet de votre demande.", "Choose the subject of your request.");
  if (values.message.length < 10)
    fieldErrors.message = tr(
      "Décrivez votre besoin en quelques mots (10 caractères minimum).",
      "Describe what you need in a few words (10 characters minimum).",
    );
  if (values.message.length > 4000)
    fieldErrors.message = tr("Votre message est trop long (4 000 caractères maximum).", "Your message is too long (4,000 characters maximum).");
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  if (!isBackendConfigured()) {
    return {
      error: tr(
        `L'envoi du formulaire n'est pas encore activé. Écrivez-nous directement à ${CONTACT_EMAIL}.`,
        `This form cannot send messages yet. Write to us directly at ${CONTACT_EMAIL}.`,
      ),
      values,
    };
  }

  const result = await django("/contact", {
    method: "POST",
    body: {
      name: values.name,
      company: values.company,
      business_type: values.businessType,
      email: values.email,
      phone: values.phone,
      subject: values.subject,
      message: values.message,
      language: await getLang(),
    },
  });
  if (!result.ok) {
    return {
      error: backendError(result, tr, [
        `Le message n'a pas pu partir. Réessayez, ou écrivez-nous à ${CONTACT_EMAIL}.`,
        `Your message could not be sent. Try again, or write to us at ${CONTACT_EMAIL}.`,
      ]),
      values,
    };
  }

  return {
    ok: true,
    message: tr(
      `Merci ${values.name.split(" ")[0]}, votre message est envoyé. L'équipe KUSA vous répond à ${values.email}.`,
      `Thank you ${values.name.split(" ")[0]}, your message has been sent. The KUSA team will reply to ${values.email}.`,
    ),
  };
}
