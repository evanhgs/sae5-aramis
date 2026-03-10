/**
 * Voice features for the preparateur interface.
 * Uses the Web Speech API (Chrome/Chromium only).
 * Gracefully degrades when unavailable.
 */

// Web Speech API types (not in standard TypeScript lib.dom.d.ts)
interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItem;
}
interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}
interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  onnomatch: ((event: SpeechRecognitionEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRConstructor = new () => SpeechRecognition;

// ============================================================
// TTS — Text-to-Speech
// ============================================================

/**
 * Speaks the picking location and quantity for the current line.
 * Cancels any ongoing utterance before speaking.
 */
export function speakLigne(
  zone: string,
  allee: number | string,
  emplacement: number | string,
  niveau: string,
  quantite: number,
): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  const text = `Zone ${zone}, allée ${allee}, emplacement ${emplacement}, niveau ${niveau}, quantité ${quantite}`;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 0.9;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  ttsSpeaking = true;
  utterance.onend = () => { ttsSpeaking = false; };
  utterance.onerror = () => { ttsSpeaking = false; };

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

/**
 * Speaks an arbitrary message in French.
 */
export function speakMessage(message: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "fr-FR";
  utterance.rate = 0.95;

  ttsSpeaking = true;
  utterance.onend = () => { ttsSpeaking = false; };
  utterance.onerror = () => { ttsSpeaking = false; };

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// ============================================================
// STT — Speech-to-Text
// ============================================================

type VoiceCallbacks = {
  onValider: () => void;
  onManquant: () => void;
  onRetour: () => void;
  /** Re-speak the current picking location */
  onRepete?: () => void;
  /** User asked for help */
  onAide?: () => void;
  onError?: (error: string) => void;
};

// Errors that cannot be recovered by restarting
const FATAL_ERRORS = ["not-allowed", "service-not-allowed"];

// Maximum consecutive network errors before giving up
const MAX_NETWORK_ERRORS = 5;

// Tracks whether TTS is currently speaking — STT will not restart while true
let ttsSpeaking = false;

const VALIDER_KEYWORDS = ["colis pris", "validé", "ok", "oui", "valider", "suivant"];
const MANQUANT_KEYWORDS = ["manquant", "absent", "manque"];
const RETOUR_KEYWORDS = ["retour", "précédent", "annuler"];
const REPETE_KEYWORDS = ["répète", "répéter", "répétez", "rappelle"];
const AIDE_KEYWORDS = ["aide", "aider", "aidez", "help"];

/**
 * Starts continuous voice recognition and maps spoken keywords to actions.
 * Returns a cleanup function (call it to stop listening), or null if unavailable.
 */
export function startVoiceRecognition(
  callbacks: VoiceCallbacks,
): (() => void) | null {
  console.log("[STT] startVoiceRecognition() appelé");

  if (typeof window === "undefined") {
    console.warn("[STT] window indisponible (SSR) — abandon");
    return null;
  }

  const SR =
    (window as Window & { SpeechRecognition?: SRConstructor }).SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: SRConstructor }).webkitSpeechRecognition;

  if (!SR) {
    console.warn("[STT] SpeechRecognition non disponible dans ce navigateur");
    console.log("[STT] navigator.userAgent:", navigator.userAgent);
    return null;
  }

  console.log("[STT] SpeechRecognition disponible, création de l'instance...");

  const recognition = new SR();
  recognition.lang = "fr-FR";
  recognition.continuous = false; // false = more reliable result delivery; onend auto-restarts
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  console.log("[STT] config: lang=fr-FR, continuous=false, interimResults=false, maxAlternatives=3");

  recognition.onstart = () => {
    console.log("[STT] ✅ onstart — reconnaissance démarrée et micro ouvert");
  };

  recognition.onaudiostart = () => {
    console.log("[STT] 🎙️ onaudiostart — capture audio commencée");
  };

  recognition.onspeechstart = () => {
    console.log("[STT] 🗣️ onspeechstart — parole détectée !");
  };

  recognition.onspeechend = () => {
    console.log("[STT] ⏹️ onspeechend — fin de parole détectée");
  };

  recognition.onaudioend = () => {
    console.log("[STT] 🔇 onaudioend — capture audio terminée");
  };

  recognition.onnomatch = (event: SpeechRecognitionEvent) => {
    console.warn("[STT] onnomatch — audio capturé mais rien reconnu", event);
  };


  let fatalError = false;
  let restartCount = 0;
  let networkErrorCount = 0;
  let pendingRestartDelay = 0;

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    console.error(`[STT] ❌ onerror — code: "${event.error}"`, event.message ?? "");

    const diagnostics: Record<string, string> = {
      "not-allowed":
        "Permission micro refusée. Vérifiez les paramètres du navigateur (chrome://settings/content/microphone).",
      "service-not-allowed":
        "Service STT non autorisé (contexte non sécurisé HTTP? ou politique navigateur).",
      network:
        "Erreur réseau — la Web Speech API envoie l'audio à Google. Vérifiez la connexion et que le réseau n'est pas bloqué.",
      "no-speech":
        "Aucune parole détectée pendant le timeout. L'instance va redémarrer.",
      "audio-capture":
        "Aucun micro trouvé ou micro utilisé par une autre application.",
      aborted:
        "Reconnaissance interrompue (arrêt volontaire ou collision avec autre instance).",
      "language-not-supported":
        "La langue fr-FR n'est pas supportée — essayer en-US?",
      "bad-grammar":
        "Grammaire invalide (ne devrait pas arriver sans grammaire custom).",
    };

    const diag = diagnostics[event.error];
    if (diag) console.error(`[STT]   → Diagnostic: ${diag}`);

    if (FATAL_ERRORS.includes(event.error)) {
      fatalError = true;
      console.error("[STT] ERREUR FATALE — arrêt définitif de la reconnaissance");
      callbacks.onError?.(event.error);
    } else if (event.error === "network") {
      networkErrorCount++;
      // Exponential backoff: 1s, 2s, 4s, 8s, then give up
      pendingRestartDelay = Math.min(1000 * 2 ** (networkErrorCount - 1), 8000);
      console.warn(
        `[STT] erreur réseau #${networkErrorCount}/${MAX_NETWORK_ERRORS} — redémarrage dans ${pendingRestartDelay}ms`,
      );
      if (networkErrorCount >= MAX_NETWORK_ERRORS) {
        fatalError = true;
        console.error("[STT] Trop d'erreurs réseau consécutives — arrêt de la reconnaissance vocale.");
        callbacks.onError?.("network");
      }
    }
  };

  // Reset network error counter on successful result
  const origOnResult = (event: SpeechRecognitionEvent) => {
    networkErrorCount = 0;
    pendingRestartDelay = 0;

    console.log("[STT] onresult — résultats reçus, nb total:", event.results.length);

    const result = event.results[event.results.length - 1];
    console.log("[STT] dernier résultat — isFinal:", result.isFinal);

    if (!result.isFinal) {
      console.log("[STT] résultat intermédiaire ignoré");
      return;
    }

    for (let i = 0; i < result.length; i++) {
      const alt = result[i];
      console.log(`[STT]   alternative[${i}]: "${alt.transcript}" (confiance: ${Math.round(alt.confidence * 100)}%)`);
    }

    const transcript = result[0].transcript.toLowerCase().trim();
    const confidence = Math.round(result[0].confidence * 100);
    console.log(`[STT] ▶ transcript retenu: "${transcript}" (confiance: ${confidence}%)`);

    if (VALIDER_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: VALIDER");
      callbacks.onValider();
    } else if (MANQUANT_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: MANQUANT");
      callbacks.onManquant();
    } else if (RETOUR_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: RETOUR");
      callbacks.onRetour();
    } else if (REPETE_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: RÉPÈTE");
      callbacks.onRepete?.();
    } else if (AIDE_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: AIDE");
      callbacks.onAide?.();
    } else {
      console.log("[STT]   aucun mot-clé reconnu dans:", transcript);
    }
  };
  recognition.onresult = origOnResult;

  // Restart automatically on end — but not after fatal error or while TTS is speaking
  recognition.onend = () => {
    restartCount++;
    console.log(`[STT] onend #${restartCount} — fatalError=${fatalError} ttsSpeaking=${ttsSpeaking} delay=${pendingRestartDelay}ms`);
    if (fatalError) {
      console.warn("[STT] pas de redémarrage après erreur fatale");
      return;
    }

    const delay = pendingRestartDelay || 0;
    pendingRestartDelay = 0;

    const doRestart = () => {
      if (ttsSpeaking) {
        console.log("[STT] TTS en cours — redémarrage différé...");
        const waitAndRestart = () => {
          if (ttsSpeaking) {
            setTimeout(waitAndRestart, 150);
          } else {
            console.log("[STT] TTS terminé — redémarrage STT");
            try { recognition.start(); } catch (e) { console.warn("[STT] échec du redémarrage différé:", e); }
          }
        };
        setTimeout(waitAndRestart, 150);
        return;
      }
      console.log("[STT] redémarrage automatique...");
      try {
        recognition.start();
      } catch (e) {
        console.warn("[STT] échec du redémarrage:", e);
      }
    };

    if (delay > 0) {
      setTimeout(doRestart, delay);
    } else {
      doRestart();
    }
  };

  console.log("[STT] appel de recognition.start()...");
  try {
    recognition.start();
  } catch (e) {
    console.error("[STT] exception lors de recognition.start():", e);
    return null;
  }

  return () => {
    console.log("[STT] cleanup — arrêt de la reconnaissance");
    recognition.onend = null;
    recognition.stop();
  };
}

/**
 * Requests microphone permission via getUserMedia.
 * Must be called in response to a user gesture if permission is not yet granted.
 * Returns true if permission was granted.
 */
export async function requestMicrophonePermission(): Promise<boolean> {
  console.log("[MIC] requestMicrophonePermission() — demande getUserMedia...");

  if (typeof navigator === "undefined") {
    console.warn("[MIC] navigator indisponible (SSR)");
    return false;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    console.warn("[MIC] navigator.mediaDevices.getUserMedia indisponible");
    console.log("[MIC] navigator.mediaDevices:", navigator.mediaDevices);
    return false;
  }

  try {
    console.log("[MIC] appel getUserMedia({ audio: true })...");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const tracks = stream.getTracks();
    console.log(`[MIC] ✅ permission accordée — ${tracks.length} piste(s) audio obtenue(s)`);
    tracks.forEach((t, i) => {
      console.log(`[MIC]   track[${i}]: label="${t.label}", kind=${t.kind}, state=${t.readyState}`);
      t.stop();
    });
    console.log("[MIC] pistes arrêtées (on avait juste besoin de la permission)");
    return true;
  } catch (err) {
    if (err instanceof DOMException) {
      console.error(`[MIC] ❌ DOMException: name=${err.name}, message="${err.message}"`);
      if (err.name === "NotAllowedError") {
        console.error("[MIC] → Permission refusée par l'utilisateur ou bloquée par le navigateur");
      } else if (err.name === "NotFoundError") {
        console.error("[MIC] → Aucun micro trouvé sur cet appareil");
      } else if (err.name === "NotReadableError") {
        console.error("[MIC] → Micro trouvé mais inaccessible (utilisé par autre app?)");
      } else if (err.name === "SecurityError") {
        console.error("[MIC] → Contexte non sécurisé (HTTP au lieu de HTTPS ?)");
      }
    } else {
      console.error("[MIC] ❌ erreur inconnue:", err);
    }
    return false;
  }
}

/**
 * Returns the current microphone permission state without prompting the user.
 * Returns "unknown" if the Permissions API is unavailable.
 */
export async function getMicrophonePermissionState(): Promise<"granted" | "denied" | "unknown"> {
  console.log("[MIC] getMicrophonePermissionState()...");

  if (typeof navigator === "undefined" || !navigator.permissions) {
    console.warn("[MIC] Permissions API indisponible — retour 'unknown'");
    return "unknown";
  }

  try {
    const result = await navigator.permissions.query({ name: "microphone" as PermissionName });
    console.log(`[MIC] permission state: "${result.state}"`);
    if (result.state === "granted") return "granted";
    if (result.state === "denied") return "denied";
    return "unknown";
  } catch (e) {
    console.warn("[MIC] permissions.query() a échoué:", e);
    return "unknown";
  }
}

/**
 * Returns true if the Web Speech API (STT) is available in this browser.
 */
export function isSpeechRecognitionAvailable(): boolean {
  if (typeof window === "undefined") return false;
  return !!(
    (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: unknown })
      .webkitSpeechRecognition
  );
}
