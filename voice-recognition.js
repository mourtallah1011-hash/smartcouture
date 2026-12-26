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
    language: "La reconnaissance vocale française n'est pas disponible sur cet appareil.",
    "language-not-supported": "La reconnaissance vocale française n'est pas disponible sur cet appareil."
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

  const MAX_RECORDING_MS = 60000;
  const SERVER_FALLBACK_ERRORS = ["service-not-allowed", "network", "language-not-supported", "language"];
  const RECORDING_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

  function isAppleMobile(windowObject) {
    const navigatorObject = windowObject.navigator || {};
    return /iPad|iPhone|iPod/.test(navigatorObject.userAgent || "") ||
      (navigatorObject.platform === "MacIntel" && navigatorObject.maxTouchPoints > 1);
  }

  function create(windowObject, callbacks = {}) {
    let recognition = null;
    let activeButton = null;
    let pendingStart = null;
    let permissionPending = false;
    let permissionRequestId = 0;
    let stoppedByUser = false;
    let recordingSession = null;
    let serverPreferred = false;

    // Solution de secours : enregistrement local puis transcription par l'API serveur.
    function canRecord() {
      return typeof callbacks.transcribe === "function" &&
        typeof windowObject.MediaRecorder === "function" &&
        Boolean(windowObject.navigator?.mediaDevices?.getUserMedia) &&
        windowObject.isSecureContext !== false;
    }

    function shouldUseServer() {
      if (!canRecord()) return false;
      const Recognition = windowObject.SpeechRecognition || windowObject.webkitSpeechRecognition;
      return !Recognition || serverPreferred || windowObject.navigator?.standalone === true;
    }

    function releaseMicrophone(session) {
      clearTimeout(session.timer);
      session.stream?.getTracks?.().forEach((track) => track.stop());
      session.stream = null;
    }

    function endRecording(session, phase, details = {}) {
      releaseMicrophone(session);
      if (recordingSession === session) recordingSession = null;
      setListening(session.button, false, { phase, server: true, ...details });
    }

    function failRecording(session, message) {
      endRecording(session, "error");
      callbacks.onError?.(message, session.button);
    }

    async function transcribeRecording(session) {
      releaseMicrophone(session);
      if (recordingSession !== session) return;
      const type = session.recorder.mimeType || session.chunks[0]?.type || "audio/mp4";
      const audio = new (windowObject.Blob || Blob)(session.chunks, { type });
      if (!audio.size) {
        failRecording(session, ERROR_MESSAGES["no-speech"]);
        return;
      }
      setListening(session.button, false, { phase: "transcribing", server: true });
      try {
        const text = String(await callbacks.transcribe(audio) || "").trim();
        if (recordingSession !== session) return;
        if (!text) {
          failRecording(session, ERROR_MESSAGES["no-speech"]);
          return;
        }
        session.onTranscript?.(text);
        endRecording(session, "finished", { transcriptReceived: true });
      } catch (error) {
        if (recordingSession !== session) return;
        failRecording(session, error?.message || "La transcription a échoué. Saisissez le texte au clavier.");
      }
    }

    async function startRecording(session) {
      const { button } = session;
      setListening(button, true, { phase: "permission", server: true });
      try {
        const consent = callbacks.requestConsent ? await callbacks.requestConsent(button) : true;
        if (recordingSession !== session) return;
        if (!consent) {
          failRecording(session, "Enregistrement annulé. Vous pouvez saisir votre demande au clavier.");
          return;
        }
        const stream = await windowObject.navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false
        });
        if (recordingSession !== session) {
          stream?.getTracks?.().forEach((track) => track.stop());
          return;
        }
        session.stream = stream;
        const Recorder = windowObject.MediaRecorder;
        const mimeType = RECORDING_TYPES.find((type) => Recorder.isTypeSupported?.(type));
        const recorder = new Recorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
        session.recorder = recorder;
        recorder.ondataavailable = (event) => { if (event.data?.size) session.chunks.push(event.data); };
        recorder.onerror = () => failRecording(session, "L'enregistrement audio a échoué. Réessayez.");
        recorder.onstop = () => { transcribeRecording(session); };
        recorder.start();
        session.timer = setTimeout(() => stopRecording(), MAX_RECORDING_MS);
        setListening(button, true, { phase: "listening", server: true });
      } catch (error) {
        if (recordingSession !== session) return;
        failRecording(session, error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError"
          ? ERROR_MESSAGES["not-allowed"]
          : error?.name === "NotFoundError"
            ? ERROR_MESSAGES["audio-capture"]
            : "Impossible d'enregistrer avec ce microphone. Saisissez le texte au clavier.");
      }
    }

    function stopRecording() {
      const session = recordingSession;
      if (!session) return false;
      if (!session.recorder) {
        endRecording(session, "cancelled");
        return true;
      }
      if (session.recorder.state !== "inactive") {
        clearTimeout(session.timer);
        session.recorder.stop();
      }
      return true;
    }

    // Abandonne toute écoute sans rien transcrire ni envoyer (fermeture du panneau).
    function cancel() {
      pendingStart = null;
      const session = recordingSession;
      if (session) {
        recordingSession = null;
        if (session.recorder) {
          session.recorder.onstop = null;
          if (session.recorder.state !== "inactive") session.recorder.stop();
        }
        releaseMicrophone(session);
        setListening(session.button, false, { phase: "cancelled", server: true });
      }
      if (permissionPending) stop();
      const instance = recognition;
      if (instance) {
        const button = activeButton;
        recognition = null;
        activeButton = null;
        instance.onstart = instance.onresult = instance.onerror = instance.onend = null;
        try {
          if (instance.abort) instance.abort();
          else instance.stop();
        } catch {}
        setListening(button, false, { phase: "cancelled" });
      }
    }


    function setListening(button, listening, details = {}) {
      button?.classList.toggle("on", listening);
      button?.setAttribute("aria-pressed", String(listening));
      callbacks.onState?.(listening, button, details);
    }

    function reportError(error, button = activeButton) {
      callbacks.onError?.(ERROR_MESSAGES[error] || `Erreur de reconnaissance vocale (${error || "inconnue"}).`, button);
    }

    function stop() {
      if (recordingSession) return stopRecording();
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
      instance.interimResults = Boolean(callbacks.onInterim);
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
        const queued = pendingStart;
        pendingStart = null;
        if (queued) {
          start(queued.button, queued.onTranscript);
          return;
        }
        if (canRecord() && SERVER_FALLBACK_ERRORS.includes(event.error)) {
          serverPreferred = true;
          callbacks.onError?.("La reconnaissance du navigateur est indisponible. Touchez de nouveau le micro pour utiliser la transcription sécurisée.", button);
          return;
        }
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
      if (recordingSession) {
        if (recordingSession.button === button) {
          // Deuxième appui : terminer l'enregistrement (ignoré pendant la transcription).
          if (!recordingSession.recorder || recordingSession.recorder.state !== "inactive") stopRecording();
          return true;
        }
        cancel();
      }
      if (!recognition && !permissionPending && shouldUseServer()) {
        recordingSession = { button, onTranscript, recorder: null, stream: null, chunks: [], timer: null };
        startRecording(recordingSession);
        return true;
      }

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
            ? "La reconnaissance vocale n'est pas disponible dans cette application iPhone installée. Ouvrez SAMA ATELIER dans Safari ou utilisez la saisie au clavier."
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

      // iPhone / iPad : start() doit rester dans le geste de l'utilisateur.
      if (isAppleMobile(windowObject)) return beginRecognition(button, onTranscript);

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

    return { start, stop, cancel };
  }

  return { create, parseSpokenNumber };
});
