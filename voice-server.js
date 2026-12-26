/* SmartCouture — transcription de secours via /api/transcribe (aucune clé côté navigateur). */
(function () {
  const CONSENT_KEY = "smartcouture_voice_consent_v1";
  const REQUEST_TIMEOUT_MS = 45000;
  let consentMemory = false;
  let pendingConsent = null;

  function consentKey() {
    return `${CONSENT_KEY}:${window.__SmartCoutureUser?.id || "anonyme"}`;
  }

  function hasConsent() {
    try {
      return consentMemory || window.localStorage.getItem(consentKey()) === "yes";
    } catch (_) {
      return consentMemory;
    }
  }

  function requestConsent() {
    if (hasConsent()) return Promise.resolve(true);
    if (pendingConsent) return pendingConsent;
    pendingConsent = new Promise((resolve) => {
      const dialog = document.createElement("div");
      dialog.className = "voice-consent no-print";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-label", "Consentement à l'enregistrement vocal");
      dialog.innerHTML = `
        <div class="voice-consent-box">
          <strong>Enregistrement vocal</strong>
          <p>Ce navigateur ne transcrit pas lui-même la voix. Votre enregistrement (60 secondes maximum) sera envoyé à OpenAI pour être transformé en texte. SAMA ATELIER ne le conserve pas. Évitez de dicter des données sensibles.</p>
          <div class="voice-consent-actions">
            <button type="button" class="btn-ghost" data-consent="no">Refuser</button>
            <button type="button" class="btn-primary" data-consent="yes">Autoriser</button>
          </div>
        </div>`;
      dialog.querySelectorAll("[data-consent]").forEach((button) => {
        button.onclick = (event) => {
          event.stopPropagation();
          const accepted = button.dataset.consent === "yes";
          if (accepted) {
            consentMemory = true;
            try { window.localStorage.setItem(consentKey(), "yes"); } catch (_) {}
          }
          dialog.remove();
          pendingConsent = null;
          resolve(accepted);
        };
      });
      document.body.appendChild(dialog);
    });
    return pendingConsent;
  }

  async function transcribe(audio) {
    const client = await window.supabaseReady;
    if (!client) throw new Error("Supabase est indisponible. Reconnectez-vous puis réessayez.");
    const { data, error } = await client.auth.getSession();
    const token = data?.session?.access_token;
    if (error || !token) throw new Error("Session expirée. Reconnectez-vous avant d'utiliser le micro.");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await fetch("/api/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Audio-Type": audio.type,
          Authorization: `Bearer ${token}`
        },
        body: audio,
        signal: controller.signal
      });
    } catch (_) {
      throw new Error("Transcription injoignable. Vérifiez Internet ou saisissez le texte au clavier.");
    } finally {
      clearTimeout(timer);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || `La transcription a répondu HTTP ${response.status}.`);
    return payload.text;
  }

  window.SmartCoutureVoiceServer = { transcribe, requestConsent };
})();
