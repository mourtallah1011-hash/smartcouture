(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SmartCoutureVoice = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const ERROR_MESSAGES = {
    unsupported: "La reconnaissance vocale n'est pas prise en charge par ce navigateur. Utilisez la saisie au clavier ou un navigateur compatible.",
    "not-allowed": "Autorisation du microphone refusée. Vérifiez les permissions du navigateur.",
    "service-not-allowed": "Le service de reconnaissance vocale est bloqué par le navigateur.",
    "no-speech": "Aucune parole détectée. Réessayez en parlant près du microphone.",
    "audio-capture": "Aucun microphone utilisable n'a été détecté.",
    network: "La reconnaissance vocale a échoué à cause du réseau. Vérifiez votre connexion.",
    aborted: "Écoute arrêtée.",
    language: "La reconnaissance vocale française n'est pas disponible sur cet appareil."
  };

  function create(windowObject, callbacks = {}) {
    let recognition = null;
    let activeButton = null;
    let pendingStart = null;
    let stoppedByUser = false;

    function setListening(button, listening, details = {}) {
      button?.classList.toggle("on", listening);
      button?.setAttribute("aria-pressed", String(listening));
      callbacks.onState?.(listening, button, details);
    }

    function reportError(error, button = activeButton) {
      callbacks.onError?.(ERROR_MESSAGES[error] || `Erreur de reconnaissance vocale (${error || "inconnue"}).`, button);
    }

    function stop() {
      if (!recognition) return false;
      stoppedByUser = true;
      try {
        recognition.stop();
      } catch {
        const button = activeButton;
        recognition = null;
        activeButton = null;
        setListening(button, false);
      }
      return true;
    }

    function start(button, onTranscript) {
      if (recognition) {
        if (button === activeButton) {
          pendingStart = null;
          stop();
        } else {
          pendingStart = { button, onTranscript };
          stop();
        }
        return true;
      }

      const Recognition = windowObject.SpeechRecognition || windowObject.webkitSpeechRecognition;
      if (!Recognition) {
        reportError("unsupported", button);
        return false;
      }
      const hostname = windowObject.location?.hostname;
      const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
      if (windowObject.isSecureContext === false && !isLocal) {
        callbacks.onError?.("La reconnaissance vocale nécessite une page HTTPS sécurisée.", button);
        return false;
      }

      const instance = new Recognition();
      recognition = instance;
      activeButton = button;
      stoppedByUser = false;
      let transcriptReceived = false;
      instance.lang = "fr-FR";
      instance.interimResults = false;
      instance.maxAlternatives = 1;
      instance.onstart = () => setListening(button, true);
      instance.onresult = (event) => {
        const transcripts = [];
        for (let index = event.resultIndex || 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (result.isFinal && result[0]?.transcript) transcripts.push(result[0].transcript.trim());
        }
        const transcript = transcripts.filter(Boolean).join(" ");
        if (transcript) {
          transcriptReceived = true;
          onTranscript?.(transcript);
        }
      };
      instance.onerror = (event) => {
        if (!(stoppedByUser && event.error === "aborted")) reportError(event.error);
      };
      instance.onend = () => {
        if (recognition !== instance) return;
        const next = pendingStart;
        recognition = null;
        activeButton = null;
        pendingStart = null;
        setListening(button, false, { transcriptReceived, stoppedByUser });
        if (next) start(next.button, next.onTranscript);
      };
      try {
        instance.start();
        return true;
      } catch (error) {
        recognition = null;
        activeButton = null;
        setListening(button, false);
        callbacks.onError?.(error?.name === "NotAllowedError"
          ? ERROR_MESSAGES["not-allowed"]
          : "Impossible de démarrer la reconnaissance vocale. Réessayez.", button);
        return false;
      }
    }

    return { start, stop };
  }

  return { create };
});
