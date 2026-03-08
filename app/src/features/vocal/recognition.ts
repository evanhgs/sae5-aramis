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
}
interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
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
  onError?: (error: string) => void;
};

// Errors that cannot be recovered by restarting
const FATAL_ERRORS = ["not-allowed", "service-not-allowed", "network"];

const VALIDER_KEYWORDS = ["valider", "validé", "ok", "oui", "suivant"];
const MANQUANT_KEYWORDS = ["manquant", "absent", "manque"];
const RETOUR_KEYWORDS = ["retour", "précédent", "annuler"];

/**
 * Starts continuous voice recognition and maps spoken keywords to actions.
 * Returns a cleanup function (call it to stop listening), or null if unavailable.
 */
export function startVoiceRecognition(
  callbacks: VoiceCallbacks,
): (() => void) | null {
  if (typeof window === "undefined") return null;

  const SR =
    (window as Window & { SpeechRecognition?: SRConstructor }).SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: SRConstructor }).webkitSpeechRecognition;

  if (!SR) return null;

  const recognition = new SR();
  recognition.lang = "fr-FR";
  recognition.continuous = true;
  recognition.interimResults = false;

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    const result = event.results[event.results.length - 1];
    if (!result.isFinal) return;

    const transcript = result[0].transcript.toLowerCase().trim();
    const confidence = Math.round(result[0].confidence * 100);

    console.log(`[STT] entendu: "${transcript}" (confiance: ${confidence}%)`);

    if (VALIDER_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: VALIDER");
      callbacks.onValider();
    } else if (MANQUANT_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: MANQUANT");
      callbacks.onManquant();
    } else if (RETOUR_KEYWORDS.some((w) => transcript.includes(w))) {
      console.log("[STT] → action: RETOUR");
      callbacks.onRetour();
    } else {
      console.log("[STT] → aucun mot-clé reconnu. Mots valides:", {
        valider: VALIDER_KEYWORDS,
        manquant: MANQUANT_KEYWORDS,
        retour: RETOUR_KEYWORDS,
      });
    }
  };

  let fatalError = false;

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    console.warn("[STT] erreur:", event.error);
    if (FATAL_ERRORS.includes(event.error)) {
      fatalError = true;
      const msg = event.error === "network"
        ? "Reconnaissance vocale indisponible (pas de connexion aux serveurs Google). Utilisez les boutons."
        : "Microphone non autorisé — mode tactile uniquement";
      console.warn("[STT]", msg);
      callbacks.onError?.(event.error);
    }
  };

  // Restart automatically on end — but not after a fatal error
  recognition.onend = () => {
    if (fatalError) return;
    try {
      recognition.start();
    } catch {
      // Already stopped intentionally
    }
  };

  recognition.start();

  return () => {
    recognition.onend = null;
    recognition.stop();
  };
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
