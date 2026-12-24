(function (root, factory) {
  const normalize = factory();
  if (typeof module === "object" && module.exports) module.exports = normalize;
  else root.SmartCoutureAuthErrors = normalize;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const PRODUCTION_ORIGIN = "https://smartcouture.vercel.app";

  function describe(error) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").toLowerCase();
    const status = Number(error?.status || error?.statusCode || 0);

    if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
      return {
        kind: "unconfirmed",
        message: "Cette adresse e-mail n'est pas encore confirmée. Renvoyez l'e-mail de confirmation pour continuer."
      };
    }
    if (code === "user_already_exists" || code === "email_exists") {
      return {
        kind: "already_exists",
        message: "Cette adresse semble déjà associée à un compte. Essayez de vous connecter ou de réinitialiser votre mot de passe."
      };
    }
    if (code === "invalid_credentials" || code === "user_not_found" || message.includes("invalid login credentials")) {
      return { kind: "invalid_credentials", message: "Adresse e-mail ou mot de passe incorrect." };
    }
    if (code === "weak_password" || message.includes("password should be")) {
      return { kind: "weak_password", message: "Choisissez un mot de passe plus robuste, d'au moins 8 caractères." };
    }
    if (
      error?.name === "TypeError" ||
      message.includes("failed to fetch") ||
      message.includes("networkerror") ||
      message.includes("network request failed") ||
      message.includes("load failed") ||
      message.includes("internet disconnected")
    ) {
      return { kind: "network", message: "Connexion Internet indisponible. Vérifiez le réseau de cet appareil puis réessayez." };
    }
    if (status >= 500) {
      return { kind: "service", message: "Supabase ne répond pas pour le moment. Réessayez dans quelques minutes." };
    }
    if (code.includes("otp_expired") || code.includes("token_expired") || code.includes("access_denied")) {
      return {
        kind: "expired_link",
        message: "Ce lien de confirmation est expiré ou déjà utilisé. Demandez un nouvel e-mail de confirmation."
      };
    }
    return {
      kind: "unknown",
      message: error?.message || "La demande d'authentification a échoué. Réessayez."
    };
  }

  function redirectUrl(path, location) {
    const localHosts = ["localhost", "127.0.0.1", "::1"];
    const origin = localHosts.includes(location.hostname) ? location.origin : PRODUCTION_ORIGIN;
    return new URL(path, origin).href;
  }

  return { describe, redirectUrl };
});
