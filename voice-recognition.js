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

  function parseSpokenNumber(text) {
    if (typeof text !== "string") return null;
    const normalized = text
      .toLocaleLowerCase("fr-FR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[,\u202f\u00a0 ]+/g, match => match.includes(",") ? "." : " ")
      .replace(/\bvirgule\b/g, ".")
      .replace(/[^\d.]/g, " ");
    const matches = normalized.match(/(?:\d+(?:\.\d+)?)|(?:\.\d+)/g);
    if (!matches) return null;
    if (matches.length !== 1) return null;
    const value = Number(matches[0]);
    return Number.isFinite(value) ? value : null;
  }

  function create(windowObject, callbacks = {}) {
    let recognition = null;
    let activeButton = null;
    let pendingStart = null;
    let permissionPending = false;
    let permissionRequestId = 0;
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
      permissionRequestId += 1;
      if (permissionPending) {
        const button = activeButton;
        permissionPending = false;
        activeButton = null;
        setListening(button, false);
        return true;
      }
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

    function beginRecognition(button, onTranscript) {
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
      instance.interimResults = true;
      instance.continuous = false;
      instance.maxAlternatives = 1;
      instance.onstart = () => setListening(button, true, { phase: "listening" });
      instance.onresult = (event) => {
        const transcripts = [];
        const interim = [];
        for (let index = event.resultIndex || 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (!result[0]?.transcript) continue;
          if (result.isFinal) transcripts.push(result[0].transcript.trim());
          else interim.push(result[0].transcript.trim());
        }
        if (interim.length) callbacks.onInterim?.(interim.join(" "), button);
        const transcript = transcripts.filter(Boolean).join(" ");
        if (transcript) {
          transcriptReceived = true;
          setListening(button, true, { phase: "transcribing", transcriptReceived: true });
          onTranscript?.(transcript);
        }
      };
      instance.onerror = (event) => {
        setListening(button, false, { phase: "error", transcriptReceived, stoppedByUser });
        if (recognition === instance) recognition = null;
        if (activeButton === button) activeButton = null;
        if (!(stoppedByUser && event.error === "aborted")) reportError(event.error, button);
      };
      instance.onend = () => {
        if (recognition !== instance) return;
        const next = pendingStart;
        recognition = null;
        activeButton = null;
        pendingStart = null;
        setListening(button, false, { phase: "finished", transcriptReceived, stoppedByUser });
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

    function start(button, onTranscript) {
      if (recognition || permissionPending) {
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
        const installedStandalone = windowObject.navigator?.standalone === true;
        callbacks.onError?.(
          installedStandalone
            ? "La reconnaissance vocale n'est pas disponible dans cette application iPhone installée. Ouvrez SmartCouture dans Safari ou utilisez la saisie au clavier."
            : ERROR_MESSAGES.unsupported,
          button
        );
        return false;
      }
      const hostname = windowObject.location?.hostname;
      const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
      if (windowObject.isSecureContext === false && !isLocal) {
        callbacks.onError?.("La reconnaissance vocale nécessite une page HTTPS sécurisée.", button);
        return false;
      }

      const mediaDevices = windowObject.navigator?.mediaDevices;
      if (mediaDevices?.getUserMedia) {
        permissionPending = true;
        activeButton = button;
        setListening(button, true, { phase: "permission" });
        const requestId = ++permissionRequestId;
        mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        }).then((stream) => {
          if (requestId !== permissionRequestId) {
            stream?.getTracks?.().forEach((track) => track.stop());
            return;
          }
          permissionPending = false;
          stream?.getTracks?.().forEach((track) => track.stop());
          activeButton = null;
          beginRecognition(button, onTranscript);
        }).catch((error) => {
          if (requestId !== permissionRequestId) return;
          permissionPending = false;
          activeButton = null;
          setListening(button, false);
          callbacks.onError?.(
            error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError"
              ? ERROR_MESSAGES["not-allowed"]
              : error?.name === "NotFoundError"
                ? ERROR_MESSAGES["audio-capture"]
                : "Impossible d'accéder au microphone. Autorisez-le dans les réglages Safari puis réessayez.",
            button
          );
        });
        return true;
      }

      return beginRecognition(button, onTranscript);
    }

    return { start, stop };
  }

  return { create, parseSpokenNumber };
});
