"use client";
import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

type Manquant = {
  codeLigneSupport: number;
  quantiteManquante: number | null;
  quantitePrevue: number;
  datePrelevement: string | null;
  codeProduit: string | null;
  designation: string | null;
  numeroSupport: string | null;
  codeSupport: number | null;
  nomPreparateur: string | null;
  prenomPreparateur: string | null;
  codePreparateur: string | null;
};

function getHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` };
}

function ManquantsTable({ items, title }: { items: Manquant[]; title: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <span className="bg-red-100 text-red-700 font-bold text-xs px-2 py-0.5 rounded-full">{items.length}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-800 text-white">
            <tr>
              <th className="text-left px-6 py-3">Produit</th>
              <th className="text-center px-6 py-3">Qté manquante</th>
              <th className="text-center px-6 py-3">Qté prévue</th>
              <th className="text-left px-6 py-3">Support</th>
              <th className="text-left px-6 py-3">Préparateur</th>
              <th className="text-center px-6 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">Aucun manquant</td></tr>
            ) : items.map((m) => (
              <tr key={m.codeLigneSupport} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-3">
                  <p className="font-medium text-gray-900">{m.designation ?? "—"}</p>
                  <p className="text-xs text-gray-400 font-mono">{m.codeProduit}</p>
                </td>
                <td className="px-6 py-3 text-center">
                  <span className="bg-red-100 text-red-800 font-bold px-3 py-1 rounded-full">{m.quantiteManquante ?? "—"}</span>
                </td>
                <td className="px-6 py-3 text-center text-gray-600">{m.quantitePrevue}</td>
                <td className="px-6 py-3 font-mono text-xs text-gray-600">{m.numeroSupport ?? `#${m.codeSupport}`}</td>
                <td className="px-6 py-3 text-gray-700">
                  {m.prenomPreparateur ? `${m.prenomPreparateur} ${m.nomPreparateur} (${m.codePreparateur})` : "—"}
                </td>
                <td className="px-6 py-3 text-center text-xs text-gray-500">
                  {m.datePrelevement ? new Date(m.datePrelevement).toLocaleDateString("fr-FR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ColisManquantsPage() {
  const [manquants, setManquants] = useState<Manquant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/lignes/manquants", { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setManquants(d); })
      .finally(() => setLoading(false));
  }, []);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const aujourd_hui = manquants.filter((m) => m.datePrelevement && new Date(m.datePrelevement) >= todayStart);
  const anterieurs = manquants.filter((m) => !m.datePrelevement || new Date(m.datePrelevement) < todayStart);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Colis manquants</h1>
        {!loading && <span className="bg-red-600 text-white font-bold px-3 py-0.5 rounded-full">{manquants.length}</span>}
      </div>
      {loading ? (
        <div className="text-center py-20 text-gray-400">Chargement…</div>
      ) : (
        <>
          <ManquantsTable items={aujourd_hui} title="Aujourd'hui" />
          {anterieurs.length > 0 && <ManquantsTable items={anterieurs} title="Antérieurs" />}
        </>
      )}
    </div>
  );
}
