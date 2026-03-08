"use client";
import { ShoppingCart, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

type Commande = {
  codeCommande: number;
  numeroCommande: string | null;
  statut: string;
  dateCreation: string;
  client?: { codeClient: string; nomClient: string } | null;
  quai?: { numeroQuai: string; designation: string | null } | null;
  preparateur?: { nom: string; prenom: string; codePreparateur: string } | null;
};

type Preparateur = {
  id: number;
  codePreparateur: string;
  nom: string;
  prenom: string;
};

function getHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` };
}

const STATUT_STYLE: Record<string, string> = {
  EN_COURS:  "bg-orange-100 text-orange-800",
  TERMINE:   "bg-green-100 text-green-800",
  EXPEDIE:   "bg-blue-100 text-blue-800",
  EN_ATTENTE:"bg-yellow-100 text-yellow-800",
};

export default function CommandesPage() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [preparateurs, setPreparateurs] = useState<Preparateur[]>([]);
  const [assignModal, setAssignModal] = useState<Commande | null>(null);
  const [selectedPrep, setSelectedPrep] = useState<number | "">("");
  const [assigning, setAssigning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchCommandes = () => {
    fetch("/api/commandes", { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setCommandes(d); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCommandes();
    fetch("/api/users?roleUtilisateur=PREPARATEUR", { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setPreparateurs(d); });
  }, []);

  const openAssign = (c: Commande) => {
    setAssignModal(c);
    setSelectedPrep("");
    setFeedback(null);
  };

  const handleAssign = async () => {
    if (!assignModal || selectedPrep === "") return;
    setAssigning(true);
    const res = await fetch(`/api/commandes/${assignModal.codeCommande}`, {
      method: "PATCH",
      headers: { ...getHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ codePreparateur: selectedPrep }),
    });
    const data = await res.json();
    setAssigning(false);
    if (res.ok) {
      setFeedback(`${data.supportsAssignes} support(s) assigné(s)`);
      fetchCommandes();
      setTimeout(() => setAssignModal(null), 1200);
    } else {
      setFeedback(data.error ?? "Erreur");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShoppingCart className="w-6 h-6 text-gray-600" />
        <h1 className="text-2xl font-bold text-gray-900">Commandes</h1>
        <span className="bg-gray-200 text-gray-700 font-bold px-2 py-0.5 rounded-full text-sm">
          {commandes.length}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="text-left px-6 py-3">N° Commande</th>
                <th className="text-left px-6 py-3">Client</th>
                <th className="text-left px-6 py-3">Quai</th>
                <th className="text-left px-6 py-3">Préparateur</th>
                <th className="text-center px-6 py-3">Statut</th>
                <th className="text-center px-6 py-3">Date</th>
                <th className="text-center px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">Chargement…</td></tr>
              ) : commandes.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">Aucune commande</td></tr>
              ) : commandes.map((c) => (
                <tr key={c.codeCommande} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono font-bold text-gray-700">
                    {c.numeroCommande ?? `#${c.codeCommande}`}
                  </td>
                  <td className="px-6 py-3">
                    <p className="font-medium text-gray-900">{c.client?.nomClient ?? "—"}</p>
                    <p className="text-xs text-gray-400">{c.client?.codeClient}</p>
                  </td>
                  <td className="px-6 py-3 text-gray-600">
                    {c.quai?.designation ?? c.quai?.numeroQuai ?? "—"}
                  </td>
                  <td className="px-6 py-3 text-gray-700">
                    {c.preparateur
                      ? `${c.preparateur.prenom} ${c.preparateur.nom}`
                      : <span className="text-gray-400 italic">Non assigné</span>}
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUT_STYLE[c.statut] ?? "bg-gray-100 text-gray-700"}`}>
                      {c.statut}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center text-gray-500 text-xs">
                    {new Date(c.dateCreation).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {!c.preparateur && (
                      <button
                        onClick={() => openAssign(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Assigner
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal attribution */}
      {assignModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Assigner une commande</h2>
            <p className="text-sm text-gray-600">
              Commande <span className="font-mono font-bold">{assignModal.numeroCommande ?? `#${assignModal.codeCommande}`}</span>
              {assignModal.client && ` — ${assignModal.client.nomClient}`}
            </p>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Préparateur</label>
              <select
                value={selectedPrep}
                onChange={(e) => setSelectedPrep(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— Choisir un préparateur —</option>
                {preparateurs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.prenom} {p.nom} ({p.codePreparateur})
                  </option>
                ))}
              </select>
            </div>

            {feedback && (
              <p className={`text-sm font-medium ${feedback.includes("support") ? "text-green-600" : "text-red-600"}`}>
                {feedback}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setAssignModal(null)}
                className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleAssign}
                disabled={selectedPrep === "" || assigning}
                className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {assigning ? "…" : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
