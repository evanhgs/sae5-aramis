/**
 * Voice features for the preparateur interface.
 * TTS  : Web Speech API (speechSynthesis) — works on all modern browsers.
 * STT  : Web Speech API (SpeechRecognition) — Chrome/Chromium desktop + Android Chrome.
 *        Gracefully degrades when unavailable (buttons remain visible).
 *
 * Key design choices:
 *  - continuous = true  → single session, no restart loop, more reliable on Android
 *  - 300 ms delay before any restart to avoid InvalidStateError race on Android
 *  - STT is NOT auto-started on mount: mobile browsers require a user gesture first
 *  - onNumber fires when a spoken number is detected and no keyword matched
 *  - onTranscript fires on every final result (used for subtitle banner in UI)
 */

// ─── Web Speech API types (not in lib.dom.d.ts) ────────────────────────────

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

// ─── TTS voice cache ────────────────────────────────────────────────────────

let cachedVoice: SpeechSynthesisVoice | null | undefined; // undefined = not yet resolved

function getPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  if (cachedVoice !== undefined) return cachedVoice;

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null; // not ready yet — will be set via voiceschanged

  cachedVoice =
    voices.find(
      (v) => v.lang.startsWith("fr") && v.name.toLowerCase().includes("female"),
    ) ??
    voices.find((v) => v.lang === "fr-FR") ??
    voices.find((v) => v.lang.startsWith("fr")) ??
    null;

  return cachedVoice;
}

// Populate cache as soon as voices are loaded (async on Chrome)
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    cachedVoice = undefined; // reset so next call re-resolves
    getPreferredVoice();
  });
}

// ─── TTS ───────────────────────────────────────────────────────────────────

let ttsSpeaking = false;

/** Speaks the picking location for the current ligne. Cancels any ongoing utterance. */
export function speakLigne(
  zone: string,
  allee: number | string,
  emplacement: number | string,
  niveau: string,
  quantite: number,
): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const text = `Zone ${zone}, allée ${allee}, emplacement ${emplacement}, niveau ${niveau}, quantité ${quantite}`;
  _speak(text, 0.9);
}

/** Speaks an arbitrary French message. */
export function speakMessage(message: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  _speak(message, 0.95);
}

function _speak(text: string, rate: number): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = rate;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  const voice = getPreferredVoice();
  if (voice) utterance.voice = voice;

  ttsSpeaking = true;
  utterance.onend = () => {
    ttsSpeaking = false;
  };
  utterance.onerror = () => {
    ttsSpeaking = false;
  };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// ─── Number parsing ─────────────────────────────────────────────────────────

const NUMBER_WORDS: Record<string, number> = {
  zéro: 0,
  zero: 0,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  "dix-sept": 17,
  "dix sept": 17,
  "dix-huit": 18,
  "dix huit": 18,
  "dix-neuf": 19,
  "dix neuf": 19,
  vingt: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
};

/**
 * Attempts to parse a spoken number from a transcript.
 * Supports French word-numbers and digit strings.
 * Returns null if no number found.
 */
export function parseSpokenNumber(transcript: string): number | null {
  const t = transcript.toLowerCase().trim();

  // Check word-numbers (longest match first to handle "dix sept" before "dix")
  const sorted = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of sorted) {
    if (t.includes(word)) return NUMBER_WORDS[word];
  }

  // Check digit strings
  const digitMatch = t.match(/\b(\d+)\b/);
  if (digitMatch) return parseInt(digitMatch[1], 10);

  return null;
}

// ─── STT ───────────────────────────────────────────────────────────────────

type VoiceCallbacks = {
  onValider: () => void;
  onManquant: () => void;
  onRetour: () => void;
  onNumber?: (n: number) => void;
  onTranscript?: (text: string) => void;
  onRepete?: () => void;
  onAide?: () => void;
  onError?: (error: string) => void;
};

const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed"]);
const MAX_NETWORK_ERRORS = 5;
const RESTART_DELAY_MS = 300; // avoid InvalidStateError on Android

const VALIDER_KEYWORDS = [
  "colis pris",
  "validé",
  "ok",
  "oui",
  "valider",
  "suivant",
  "pris",
];
const MANQUANT_KEYWORDS = ["manquant", "absent", "manque"];
const RETOUR_KEYWORDS = ["retour", "précédent", "annuler"];
const REPETE_KEYWORDS = ["répète", "répéter", "répétez", "rappelle"];
const AIDE_KEYWORDS = ["aide", "aider", "aidez", "help"];

/**
 * Starts continuous voice recognition and maps spoken keywords to actions.
 *
 * IMPORTANT: must be called from a user-gesture handler (button click) on mobile.
 * Returns a cleanup function to stop listening, or null if STT is unavailable.
 */
export function startVoiceRecognition(
  callbacks: VoiceCallbacks,
): (() => void) | null {
  if (typeof window === "undefined") return null;

  const SR =
    (window as Window & { SpeechRecognition?: SRConstructor })
      .SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: SRConstructor })
      .webkitSpeechRecognition;

  if (!SR) {
    console.warn("[STT] SpeechRecognition unavailable in this browser.");
    return null;
  }

  const recognition = new SR();
  recognition.lang = "fr-FR";
  recognition.continuous = true; // single long-running session — more stable on Android
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  let stopped = false;
  let fatalError = false;
  let networkErrorCount = 0;

  recognition.onstart = () => {
    console.log("[STT] started");
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    console.error(`[STT] error: ${event.error}`);

    if (FATAL_ERRORS.has(event.error)) {
      fatalError = true;
      callbacks.onError?.(event.error);
      return;
    }

    if (event.error === "network") {
      networkErrorCount++;
      if (networkErrorCount >= MAX_NETWORK_ERRORS) {
        fatalError = true;
        callbacks.onError?.("network");
      }
      return;
    }

    // "no-speech" and "aborted" are non-fatal — recognition will fire onend and we restart
    if (event.error === "aborted" || event.error === "no-speech") return;
  };

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    networkErrorCount = 0;

    // With continuous=true, results accumulate; only read the latest final result
    for (let i = event.results.length - 1; i >= 0; i--) {
      const result = event.results[i];
      if (!result.isFinal) continue;

      const transcript = result[0].transcript.toLowerCase().trim();
      console.log(
        `[STT] transcript: "${transcript}" (${Math.round(result[0].confidence * 100)}%)`,
      );

      // Always notify the UI so it can display the subtitle banner
      callbacks.onTranscript?.(transcript);

      let keywordMatched = false;

      if (VALIDER_KEYWORDS.some((w) => transcript.includes(w))) {
        callbacks.onValider();
        keywordMatched = true;
      } else if (MANQUANT_KEYWORDS.some((w) => transcript.includes(w))) {
        callbacks.onManquant();
        keywordMatched = true;
      } else if (RETOUR_KEYWORDS.some((w) => transcript.includes(w))) {
        callbacks.onRetour();
        keywordMatched = true;
      } else if (REPETE_KEYWORDS.some((w) => transcript.includes(w))) {
        callbacks.onRepete?.();
        keywordMatched = true;
      } else if (AIDE_KEYWORDS.some((w) => transcript.includes(w))) {
        callbacks.onAide?.();
        keywordMatched = true;
      }

      // If no keyword matched, try to parse a standalone number (for qty input)
      if (!keywordMatched) {
        const num = parseSpokenNumber(transcript);
        if (num !== null) callbacks.onNumber?.(num);
      }

      break; // handled
    }
  };

  recognition.onend = () => {
    if (stopped || fatalError) return;

    // Restart with delay to let the browser fully close the previous session
    const delay =
      networkErrorCount > 0
        ? Math.min(1000 * 2 ** (networkErrorCount - 1), 8000)
        : RESTART_DELAY_MS;

    const doRestart = () => {
      if (stopped || fatalError) return;
      if (ttsSpeaking) {
        // Wait for TTS to finish before restarting mic
        setTimeout(doRestart, 200);
        return;
      }
      try {
        recognition.start();
      } catch (e) {
        console.warn("[STT] restart failed:", e);
      }
    };

    setTimeout(doRestart, delay);
  };

  try {
    recognition.start();
  } catch (e) {
    console.error("[STT] start() failed:", e);
    return null;
  }

  return () => {
    stopped = true;
    recognition.onend = null;
    try {
      recognition.stop();
    } catch (_) {
      /* ignore */
    }
  };
}

// ─── Microphone permission helpers ─────────────────────────────────────────

/**
 * Requests microphone permission via getUserMedia (must be called from a user gesture).
 * Returns true if permission was granted.
 */
export async function requestMicrophonePermission(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
    return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const t of stream.getTracks()) t.stop();
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the current microphone permission state without prompting.
 * Returns "unknown" if the Permissions API is unavailable.
 */
export async function getMicrophonePermissionState(): Promise<
  "granted" | "denied" | "unknown"
> {
  if (typeof navigator === "undefined" || !navigator.permissions)
    return "unknown";
  try {
    const result = await navigator.permissions.query({
      name: "microphone" as PermissionName,
    });
    if (result.state === "granted") return "granted";
    if (result.state === "denied") return "denied";
    return "unknown";
  } catch {
    return "unknown";
  }
}

/** Returns true if SpeechRecognition is available in this browser. */
export function isSpeechRecognitionAvailable(): boolean {
  if (typeof window === "undefined") return false;
  return !!(
    (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: unknown })
      .webkitSpeechRecognition
  );
}
