"use client";
import { ShoppingCart } from "lucide-react";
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

  useEffect(() => {
    fetch("/api/commandes", { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setCommandes(d); })
      .finally(() => setLoading(false));
  }, []);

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
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Chargement…</td></tr>
              ) : commandes.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Aucune commande</td></tr>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
