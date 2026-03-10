"use client";
import { Mic, MicOff, Package, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SupportViewer3D } from "@/features/packing/SupportViewer3D";
import {
  getMicrophonePermissionState,
  isSpeechRecognitionAvailable,
  requestMicrophonePermission,
  speakLigne,
  speakMessage,
  startVoiceRecognition,
} from "@/features/vocal/recognition";
import { useAuth } from "@/lib/auth";
import type { LigneSupportDTO } from "@/types/ligne-suppport";
import type { SupportRequest } from "@/types/support";

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`,
  };
}

// ─── Modal de saisie de quantité manquante ────────────────────────────────────
function ManquantModal({
  quantitePrevue,
  onConfirm,
  onCancel,
}: {
  quantitePrevue: number;
  onConfirm: (qty: number) => void;
  onCancel: () => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);

  // Build quantity options: 1 missing, 2 missing … all missing
  const options = Array.from({ length: quantitePrevue }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 md:p-10 shadow-2xl border-4 border-cyan-400 w-full max-w-md mx-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-gray-900 dark:text-white mb-2">
          Quantité manquante
        </h2>
        <p className="text-center text-gray-500 mb-6">
          Combien de colis manquent ? (sur {quantitePrevue} prévu
          {quantitePrevue > 1 ? "s" : ""})
        </p>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {options.map((qty) => (
            <button
              key={qty}
              type="button"
              onClick={() => setSelected(qty)}
              className={`min-h-[72px] rounded-xl text-3xl font-bold border-4 transition-all touch-manipulation
                ${
                  selected === qty
                    ? "bg-cyan-400 border-cyan-600 text-black scale-105"
                    : "bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-500 text-gray-800 dark:text-white"
                }`}
            >
              {qty}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xl rounded-xl min-h-[64px] touch-manipulation"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={selected === null}
            onClick={() => selected !== null && onConfirm(selected)}
            className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed
                       text-white font-bold text-xl rounded-xl min-h-[64px] touch-manipulation"
          >
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────
/**
 * Active support picking workflow.
 * - Previous / current / next colis display sorted by ordrePrelevement
 * - TTS speaks each location on change
 * - STT listens for voice commands (valider / manquant / retour)
 * - Modal for missing quantity entry
 * - Toggle to 3D palette view (Screen 5.3) with Retour / Valider buttons
 * - At completion, shows full 3D recap
 */
const TraitementPage = () => {
  const [lignes, setLignes] = useState<LigneSupportDTO[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [supportTermine, setSupportTermine] = useState(false);
  const [supportId, setSupportId] = useState<number | null>(null);
  const [typeContenant, setTypeContenant] = useState<"PALETTE" | "COMBI">("PALETTE");
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micPermission, setMicPermission] = useState<"unknown" | "granted" | "denied">("unknown");
  const [view, setView] = useState<"picking" | "3d">("picking");
  const [showManquantModal, setShowManquantModal] = useState(false);
  // Support counter (n° / total)
  const [allSupports, setAllSupports] = useState<SupportRequest[]>([]);

  const voiceAvailable = isSpeechRecognitionAvailable();
  const { user } = useAuth();

  // Stable refs so voice callbacks always see latest state
  const currentIndexRef = useRef(currentIndex);
  const lignesRef = useRef(lignes);
  const viewRef = useRef(view);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { lignesRef.current = lignes; }, [lignes]);
  useEffect(() => { viewRef.current = view; }, [view]);

  // ── Fetch active support + all supports (for counter) ─────────────
  useEffect(() => {
    if (!user?.id) return;

    const fetchData = async () => {
      const [supportRes, allRes] = await Promise.all([
        fetch(`/api/support/actif?codePreparateur=${user.id}`, { headers: getHeaders() }),
        fetch(`/api/supports?codePreparateur=${user.id}`, { headers: getHeaders() }),
      ]);

      const data: LigneSupportDTO[] = await supportRes.json();
      const allData = await allRes.json();

      setLignes(data);
      if (Array.isArray(allData)) setAllSupports(allData);

      if (data.length > 0) {
        setSupportId(data[0].codeSupport);
        setTypeContenant(data[0].typeContenant ?? "PALETTE");
      }
    };

    fetchData();
  }, [user?.id]);

  // ── TTS: speak location on each new colis ─────────────────────────
  useEffect(() => {
    if (!lignes.length || view === "3d") return;
    const line = lignes[currentIndex];
    if (!line?.position?.zone) return;
    speakLigne(
      line.position.zone,
      line.position.allee,
      line.position.emplacement,
      line.position.niveau,
      line.quantitePrevue,
    );
  }, [currentIndex, lignes, view]);

  // ── STT: start recognition (called after permission is granted) ────
  const sttCleanupRef = useRef<(() => void) | null>(null);

  const startSTT = useCallback(() => {
    if (sttCleanupRef.current) return; // already running
    const cleanup = startVoiceRecognition({
      onError: (err) => {
        setVoiceActive(false);
        setMicPermission("denied");
        setVoiceError(
          err === "network"
            ? "Voix indisponible (réseau Google bloqué). Utilisez les boutons."
            : "Micro non autorisé.",
        );
      },
      // Use refs so callbacks always see latest state — avoids stale closures
      onValider: () => {
        if (viewRef.current === "3d") {
          setView("picking");
          updateStatutRef.current("TERMINE");
        } else {
          updateStatutRef.current("TERMINE");
        }
      },
      onManquant: () => {
        if (viewRef.current !== "3d") setShowManquantModal(true);
      },
      onRetour: () => {
        if (viewRef.current === "3d") {
          setView("picking");
        } else {
          setCurrentIndex((i) => Math.max(0, i - 1));
        }
      },
      onRepete: () => {
        const line = lignesRef.current[currentIndexRef.current];
        if (line?.position?.zone) {
          speakLigne(
            line.position.zone,
            line.position.allee,
            line.position.emplacement,
            line.position.niveau,
            line.quantitePrevue,
          );
        }
      },
      onAide: () => {
        speakMessage(
          "Dites : colis pris ou validé pour valider. Manquant pour signaler un absent. Retour pour revenir. Répète pour réécouter.",
        );
      },
    });
    if (cleanup) {
      sttCleanupRef.current = cleanup;
      setVoiceActive(true);
    }
  }, []);

  // ── On mount: check existing permission, auto-start if already granted ─
  useEffect(() => {
    getMicrophonePermissionState().then((state) => {
      setMicPermission(state);
      if (state === "granted") startSTT();
    });
    return () => {
      sttCleanupRef.current?.();
      sttCleanupRef.current = null;
      setVoiceActive(false);
    };
  }, [startSTT]);

  // ── Request microphone permission on button click ──────────────────
  const handleRequestMic = useCallback(async () => {
    const granted = await requestMicrophonePermission();
    if (granted) {
      setMicPermission("granted");
      setVoiceError(null);
      startSTT();
    } else {
      setMicPermission("denied");
      setVoiceError("Micro refusé — mode tactile uniquement.");
    }
  }, [startSTT]);

  // ── Update line status ─────────────────────────────────────────────
  const updateStatut = useCallback(
    async (statut: "TERMINE" | "MANQUANT", quantiteManquante?: number) => {
      const idx = currentIndexRef.current;
      const current = lignesRef.current[idx];
      if (!current) return;

      const updated = [...lignesRef.current];
      updated[idx] = { ...updated[idx], statut };
      setLignes(updated);

      await fetch("/api/support/update-ligne", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ ligneId: current.id, statut, quantiteManquante }),
      });

      const allDone = updated.every(
        (l) => l.statut === "TERMINE" || l.statut === "MANQUANT",
      );

      if (allDone) {
        if (supportId) {
          await fetch("/api/support/terminer", {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ codeSupportId: supportId }),
          });
        }
        speakMessage("Support terminé. Bien joué !");
        setSupportTermine(true);
        return;
      }

      // Advance to next unprocessed line
      const nextIdx = updated.findIndex(
        (l, i) => i > idx && l.statut === "A_PRELEVER",
      );
      if (nextIdx !== -1) {
        setCurrentIndex(nextIdx);
      } else if (idx < updated.length - 1) {
        setCurrentIndex(idx + 1);
      }
    },
    [supportId],
  );

  const updateStatutRef = useRef(updateStatut);
  useEffect(() => { updateStatutRef.current = updateStatut; }, [updateStatut]);

  // ── Computed values ────────────────────────────────────────────────
  const supportIndex = allSupports.findIndex(
    (s) => s.codeSupport === (lignes[0]?.codeSupport ?? supportId),
  );
  const supportNum = supportIndex >= 0 ? supportIndex + 1 : 1;
  const supportTotal = allSupports.length || 1;

  // ── Empty state ────────────────────────────────────────────────────
  if (!lignes.length) {
    return (
      <div className="flex items-center justify-center w-full h-full">
        <p className="text-2xl md:text-3xl font-semibold text-gray-600 dark:text-gray-300 text-center px-4">
          Aucun support actif. Veuillez patienter.
        </p>
      </div>
    );
  }

  // ── Support terminé: 3D recap ──────────────────────────────────────
  if (supportTermine) {
    return (
      <div className="flex flex-col w-full h-full gap-4">
        <div className="text-center bg-green-100 dark:bg-green-900/30 border-4 border-green-500 rounded-2xl p-4 md:p-6">
          <h1 className="text-3xl md:text-4xl font-bold text-green-700 dark:text-green-400">
            Support terminé !
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mt-1">
            Récapitulatif de votre{" "}
            {typeContenant === "PALETTE" ? "palette" : "combi"} :
          </p>
        </div>

        <div className="flex-1 rounded-2xl overflow-hidden border-4 border-gray-800 bg-gray-100 dark:bg-gray-900 min-h-[350px]">
          <SupportViewer3D
            lignes={lignes}
            typeContenant={typeContenant}
            currentLigneId={null}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 p-3 text-center">
            <p className="text-3xl font-bold text-green-600">
              {lignes.filter((l) => l.statut === "TERMINE").length}
            </p>
            <p className="text-sm text-gray-500">Validés</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 p-3 text-center">
            <p className="text-3xl font-bold text-red-500">
              {lignes.filter((l) => l.statut === "MANQUANT").length}
            </p>
            <p className="text-sm text-gray-500">Manquants</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-blue-600 hover:bg-blue-700 text-white text-2xl md:text-3xl font-bold
                     rounded-xl min-h-[80px] w-full transition-all touch-manipulation"
        >
          Nouveau support
        </button>
      </div>
    );
  }

  const current = lignes[currentIndex];
  const prev = currentIndex > 0 ? lignes[currentIndex - 1] : null;
  const next = currentIndex < lignes.length - 1 ? lignes[currentIndex + 1] : null;

  // ── Screen 5.3: Vue palette 3D pendant le parcours ─────────────────
  if (view === "3d") {
    return (
      <div className="flex flex-col w-full h-full gap-4">
        {/* Header */}
        <div className="flex items-center justify-between bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-4">
          <div>
            <h1 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white">
              Vue palette — Colis {currentIndex + 1}/{lignes.length}
            </h1>
            <p className="text-sm text-orange-600 font-mono font-bold">
              {current.position?.zone}-{current.position?.allee}-
              {current.position?.emplacement}-{current.position?.niveau}
              {" "}&nbsp;Qté {current.quantitePrevue}
            </p>
          </div>
          {voiceActive && (
            <Mic className="w-5 h-5 text-green-500" />
          )}
        </div>

        {/* 3D view */}
        <div className="flex-1 rounded-2xl overflow-hidden border-4 border-orange-400 bg-gray-100 dark:bg-gray-900 min-h-[300px]">
          <SupportViewer3D
            lignes={lignes}
            typeContenant={typeContenant}
            currentLigneId={current.id}
          />
        </div>

        {/* Retour / Valider — Screen 5.3 */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setView("picking")}
            className="bg-red-600 hover:bg-red-700 text-white text-xl md:text-2xl font-bold
                       rounded-xl min-h-[80px] touch-manipulation transition-all"
          >
            ← Retour
          </button>
          <button
            type="button"
            onClick={() => { setView("picking"); updateStatut("TERMINE"); }}
            className="bg-green-500 hover:bg-green-600 text-white text-xl md:text-2xl font-bold
                       rounded-xl min-h-[80px] touch-manipulation transition-all"
          >
            Valider ✓
          </button>
        </div>
      </div>
    );
  }

  // ── Screen 5.2: Interface de préparation ───────────────────────────
  return (
    <>
      {/* Modal quantité manquante */}
      {showManquantModal && (
        <ManquantModal
          quantitePrevue={current.quantitePrevue}
          onConfirm={(qty) => {
            setShowManquantModal(false);
            updateStatut("MANQUANT", qty);
          }}
          onCancel={() => setShowManquantModal(false)}
        />
      )}

      <div className="bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-4 md:p-8 shadow-lg w-full flex flex-col gap-4">
        {/* Header: counters + voice + 3D toggle */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 md:w-10 md:h-10 flex-shrink-0" />
            <div>
              <h1 className="text-lg md:text-2xl font-bold text-gray-900 dark:text-white leading-tight">
                Colis {currentIndex + 1}/{lignes.length}
              </h1>
              <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400">
                Support {supportNum}/{supportTotal}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Voice indicator / permission button */}
            {!voiceAvailable ? (
              <span title="Reconnaissance vocale non disponible"><MicOff className="w-5 h-5 text-gray-300" /></span>
            ) : voiceError ? (
              <div className="flex items-center gap-1" title={voiceError}>
                <MicOff className="w-5 h-5 text-red-400" />
                <span className="text-xs text-red-400 max-w-[120px] truncate hidden md:block">{voiceError}</span>
              </div>
            ) : voiceActive ? (
              <div className="flex items-center gap-1" title="Reconnaissance vocale active">
                <Mic className="w-5 h-5 text-green-500" />
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </div>
            ) : micPermission !== "denied" ? (
              /* Permission inconnue ou non encore demandée → bouton d'activation */
              <button
                type="button"
                onClick={handleRequestMic}
                title="Activer la reconnaissance vocale"
                className="flex items-center gap-1 bg-yellow-400 hover:bg-yellow-500 text-black
                           font-bold text-xs px-2 py-1 rounded-lg touch-manipulation min-h-[36px]"
              >
                <Mic className="w-4 h-4" />
                <span className="hidden sm:inline">Micro</span>
              </button>
            ) : (
              <span title="Micro refusé"><MicOff className="w-5 h-5 text-gray-400" /></span>
            )}

            {/* 3D toggle button */}
            <button
              type="button"
              onClick={() => setView("3d")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-3 py-2 rounded-lg
                         flex items-center gap-2 touch-manipulation min-h-[48px]"
            >
              <RotateCcw className="w-4 h-4" />
              3D
            </button>
          </div>
        </div>

        {/* Previous colis */}
        {prev && (
          <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 border-2 border-gray-200 dark:border-gray-600 opacity-60">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Précédent</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
              {prev.designation}
            </p>
            {prev.position?.zone && (
              <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {prev.position.zone}-{prev.position.allee}-
                {prev.position.emplacement}-{prev.position.niveau}
              </p>
            )}
          </div>
        )}

        {/* Current colis — orange, large */}
        <div className="bg-orange-500 text-white rounded-2xl p-6 md:p-8 shadow-inner">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-bold uppercase tracking-wide opacity-80">En cours</p>
            <span className="bg-white/20 rounded-full px-3 py-1 text-sm font-bold">
              Qté : {current.quantitePrevue}
            </span>
          </div>
          <div className="text-center">
            <p className="text-4xl md:text-5xl font-bold font-mono tracking-widest mb-2">
              {current.position?.zone
                ? `${current.position.zone}-${current.position.allee}-${current.position.emplacement}-${current.position.niveau}`
                : "—"}
            </p>
            <p className="text-lg opacity-90 mt-2">{current.designation}</p>
          </div>
        </div>

        {/* Next colis */}
        {next && (
          <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 border-2 border-gray-200 dark:border-gray-600 opacity-60">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Suivant</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
              {next.designation}
            </p>
            {next.position?.zone && (
              <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {next.position.zone}-{next.position.allee}-
                {next.position.emplacement}-{next.position.niveau}
              </p>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-3 gap-3 mt-2">
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            className="bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:bg-gray-300 disabled:cursor-not-allowed
                       text-white text-lg md:text-2xl font-bold px-4 py-4 rounded-xl border-2 border-red-800
                       hover:scale-[1.02] active:scale-[0.98] transition-all touch-manipulation
                       min-h-[80px] md:min-h-[100px]"
          >
            ← Retour
          </button>

          <button
            type="button"
            onClick={() => setShowManquantModal(true)}
            className="bg-cyan-400 hover:bg-cyan-500 active:bg-cyan-600 text-black text-lg md:text-2xl
                       font-bold px-4 py-4 rounded-xl border-2 border-cyan-600
                       hover:scale-[1.02] active:scale-[0.98] transition-all touch-manipulation
                       min-h-[80px] md:min-h-[100px]"
          >
            Manquant
          </button>

          <button
            type="button"
            onClick={() => updateStatut("TERMINE")}
            className="bg-green-500 hover:bg-green-600 active:bg-green-700 text-white text-lg md:text-2xl
                       font-bold px-4 py-4 rounded-xl border-2 border-green-700
                       hover:scale-[1.02] active:scale-[0.98] transition-all touch-manipulation
                       min-h-[80px] md:min-h-[100px]"
          >
            Valider ✓
          </button>
        </div>
      </div>
    </>
  );
};

export default TraitementPage;
