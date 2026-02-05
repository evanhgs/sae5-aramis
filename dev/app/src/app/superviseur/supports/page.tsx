"use client";

import React from "react";
import axios from "axios";
import { useAuth } from "@/lib/auth";
import type { User } from "@/types/user";

type SupportRow = any;

export default function SupportsSuperviseurPage() {
  const { user, loading: authLoading } = useAuth();

  const [supports, setSupports] = React.useState<SupportRow[]>([]);
  const [preparateurs, setPreparateurs] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string>("");

  const [selectedSupport, setSelectedSupport] = React.useState<SupportRow | null>(null);
  const [assignMode, setAssignMode] = React.useState<"SELF" | "PREPA">("SELF");
  const [selectedPrepaId, setSelectedPrepaId] = React.useState<number | "">("");

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const api = React.useMemo(() => {
    return axios.create({
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  }, [token]);

  async function refresh() {
    setError("");
    setLoading(true);

    try {
      const [supportsRes, prepasRes] = await Promise.all([
        api.get("/api/supports"),
        api.get("/api/users?role=PREPARATEUR&actif=true"),
      ]);

      setSupports(supportsRes.data);
      setPreparateurs(prepasRes.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || "Erreur chargement");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const supportsDisponibles = supports.filter((s) => s.codePreparateur == null);

  async function assignSupport() {
    if (!selectedSupport) return;

    setError("");
    try {
      if (assignMode === "SELF") {
        await api.post(`/api/supports/${selectedSupport.codeSupport}/assign`, {
          assignToSelf: true,
        });
      } else {
        if (selectedPrepaId === "") {
          setError("Choisis un préparateur");
          return;
        }
        await api.post(`/api/supports/${selectedSupport.codeSupport}/assign`, {
          assigneeUserId: Number(selectedPrepaId),
        });
      }

      setSelectedSupport(null);
      setAssignMode("SELF");
      setSelectedPrepaId("");
      await refresh();
    } catch (e: any) {
      setError(e?.response?.data?.error || "Erreur attribution");
    }
  }

  if (authLoading) return <div className="p-6">Chargement...</div>;
  if (!user) return <div className="p-6">Non connecté.</div>;
  if (user.roleUtilisateur !== "SUPERVISEUR" && user.roleUtilisateur !== "ADMIN") {
    return <div className="p-6">Accès refusé.</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold">Supports disponibles</h1>

      {error && (
        <div className="p-3 rounded border border-red-300 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div>Chargement...</div>
      ) : (
        <div className="space-y-2">
          {supportsDisponibles.length === 0 ? (
            <div>Aucun support disponible.</div>
          ) : (
            supportsDisponibles.map((s) => (
              <div
                key={s.codeSupport}
                className="p-3 rounded border flex items-center justify-between"
              >
                <div>
                  <div className="font-medium">
                    Support #{s.codeSupport}{" "}
                    {s.numeroSupport ? `(${s.numeroSupport})` : ""}
                  </div>
                  <div className="text-sm opacity-70">
                    Statut: {s.statut} • Commande: {s.codeCommande} • Type:{" "}
                    {s.codeTypeContenant}
                  </div>
                </div>

                <button
                  className="px-3 py-2 rounded bg-black text-white"
                  onClick={() => setSelectedSupport(s)}
                >
                  Attribuer
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal */}
      {selectedSupport && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded p-4 w-[420px] space-y-3">
            <div className="font-semibold">
              Attribution support #{selectedSupport.codeSupport}
            </div>

            <div className="space-y-2">
              <label className="flex gap-2 items-center">
                <input
                  type="radio"
                  checked={assignMode === "SELF"}
                  onChange={() => setAssignMode("SELF")}
                />
                <span>Moi</span>
              </label>

              <label className="flex gap-2 items-center">
                <input
                  type="radio"
                  checked={assignMode === "PREPA"}
                  onChange={() => setAssignMode("PREPA")}
                />
                <span>Préparateur</span>
              </label>

              {assignMode === "PREPA" && (
                <select
                  className="border rounded p-2 w-full"
                  value={selectedPrepaId}
                  onChange={(e) =>
                    setSelectedPrepaId(e.target.value ? Number(e.target.value) : "")
                  }
                >
                  <option value="">-- Choisir --</option>
                  {preparateurs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codePreparateur} - {p.nom} {p.prenom}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                className="px-3 py-2 rounded border"
                onClick={() => setSelectedSupport(null)}
              >
                Annuler
              </button>
              <button
                className="px-3 py-2 rounded bg-black text-white"
                onClick={assignSupport}
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
