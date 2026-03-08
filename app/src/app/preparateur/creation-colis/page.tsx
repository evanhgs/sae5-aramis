"use client";
import {
  BarChart3,
  Calendar,
  CheckCircle,
  Clock,
  Hash,
  Layers,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { SupportRequest } from "@/types/support";

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`,
  };
}

function isSameDay(date: Date | string | null | undefined): boolean {
  if (!date) return false;
  const d = new Date(date);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/**
 * Right panel for the preparateur:
 * - F-PREP-02: List of assigned supports (EN_ATTENTE + EN_COURS)
 * - F-PREP-07: Personal and team stats for the day
 */
const PanneauPreparateur = () => {
  const [mySupports, setMySupports] = useState<SupportRequest[]>([]);
  const [allTermine, setAllTermine] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;

    const fetchData = async () => {
      try {
        const [myRes, allRes] = await Promise.all([
          fetch(`/api/supports?codePreparateur=${user.id}`, { headers: getHeaders() }),
          fetch("/api/supports?statut=TERMINE", { headers: getHeaders() }),
        ]);

        const myData = await myRes.json();
        const allData = await allRes.json();

        if (Array.isArray(myData)) setMySupports(myData);
        if (Array.isArray(allData)) setAllTermine(allData);
      } catch (err) {
        console.error("Erreur panneau préparateur:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [user?.id]);

  // Stats
  const myTermineToday = mySupports.filter(
    (s) => s.statut === "TERMINE" && isSameDay(s.dateFinPreparation),
  );
  const teamTermineToday = allTermine.filter((s) =>
    isSameDay(s.dateFinPreparation),
  );
  const myAssigned = mySupports.filter(
    (s) => s.statut === "EN_ATTENTE" || s.statut === "EN_COURS",
  );

  const statutLabel: Record<string, { label: string; cls: string }> = {
    EN_ATTENTE: {
      label: "En attente",
      cls: "bg-yellow-100 text-yellow-800 border-yellow-300",
    },
    EN_COURS: {
      label: "En cours",
      cls: "bg-orange-100 text-orange-800 border-orange-300",
    },
    TERMINE: {
      label: "Terminé",
      cls: "bg-green-100 text-green-800 border-green-300",
    },
    EXPEDIE: {
      label: "Expédié",
      cls: "bg-blue-100 text-blue-800 border-blue-300",
    },
  };

  return (
    <div className="bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-4 md:p-6 shadow-lg w-full flex flex-col gap-5">

      {/* ── Stats du jour ─────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">
            Statistiques du jour
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Personnel */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-700 rounded-xl p-4 text-center">
            <p className="text-4xl font-bold text-blue-700 dark:text-blue-400">
              {myTermineToday.length}
            </p>
            <div className="flex items-center justify-center gap-1 mt-1">
              <CheckCircle className="w-4 h-4 text-blue-500" />
              <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Mes supports</p>
            </div>
          </div>

          {/* Équipe */}
          <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-700 rounded-xl p-4 text-center">
            <p className="text-4xl font-bold text-green-700 dark:text-green-400">
              {teamTermineToday.length}
            </p>
            <div className="flex items-center justify-center gap-1 mt-1">
              <Users className="w-4 h-4 text-green-500" />
              <p className="text-sm text-green-600 dark:text-green-400 font-medium">Équipe</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Supports assignés ──────────────────────────────────────── */}
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-6 h-6 text-gray-600" />
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">
            Mes supports
          </h2>
          {myAssigned.length > 0 && (
            <span className="bg-orange-500 text-white text-sm font-bold px-2 py-0.5 rounded-full">
              {myAssigned.length}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-32">
            <p className="text-gray-400 animate-pulse">Chargement...</p>
          </div>
        ) : myAssigned.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <CheckCircle className="w-12 h-12 mb-2 opacity-30" />
            <p>Aucun support en attente</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {myAssigned.map((s) => {
              const st = statutLabel[s.statut] ?? {
                label: s.statut,
                cls: "bg-gray-100 text-gray-800 border-gray-300",
              };
              return (
                <div
                  key={s.codeSupport}
                  className={`rounded-xl p-3 border-2 flex items-center justify-between gap-3
                    ${s.statut === "EN_COURS"
                      ? "border-orange-300 bg-orange-50 dark:bg-orange-900/20"
                      : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900"
                    }`}
                >
                  <div className="flex items-center gap-3">
                    {s.statut === "EN_COURS" ? (
                      <Clock className="w-5 h-5 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Layers className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-1">
                        <Hash className="w-3 h-3 text-gray-400" />
                        <span className="font-bold text-gray-900 dark:text-white">
                          {s.numeroSupport ?? `Support #${s.codeSupport}`}
                        </span>
                      </div>
                      {s.dateCreation && (
                        <div className="flex items-center gap-1 text-xs text-gray-400">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {new Date(s.dateCreation).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full border ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Supports terminés aujourd'hui */}
        {myTermineToday.length > 0 && (
          <div className="mt-4 pt-4 border-t-2 border-gray-200 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-500 mb-2">
              Terminés aujourd'hui ({myTermineToday.length})
            </p>
            <div className="space-y-2 max-h-[150px] overflow-y-auto">
              {myTermineToday.map((s) => (
                <div
                  key={s.codeSupport}
                  className="flex items-center justify-between text-sm bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2 border border-green-200 dark:border-green-700"
                >
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {s.numeroSupport ?? `#${s.codeSupport}`}
                  </span>
                  <span className="text-green-600 text-xs font-bold">TERMINÉ</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PanneauPreparateur;
