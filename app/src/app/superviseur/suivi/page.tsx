"use client";
import { BarChart3, CheckCircle, Package, Users, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

type StatPrep = {
  id: number;
  nom: string;
  prenom: string;
  codePreparateur: string;
  supportsFaits: number;
  colisFaits: number;
  supportsRestants: number;
};

type Manquant = { codeLigneSupport: number; designation: string; quantiteManquante: number };

function getHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` };
}

export default function SuiviPage() {
  const [stats, setStats] = useState<StatPrep[]>([]);
  const [manquants, setManquants] = useState<Manquant[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const [statsRes, mRes] = await Promise.all([
      fetch("/api/stats", { headers: getHeaders() }),
      fetch("/api/lignes/manquants", { headers: getHeaders() }),
    ]);
    const s = await statsRes.json();
    const m = await mRes.json();
    if (Array.isArray(s)) setStats(s);
    if (Array.isArray(m)) setManquants(m);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const totalSupportsFaits = stats.reduce((acc, s) => acc + s.supportsFaits, 0);
  const totalColisFaits = stats.reduce((acc, s) => acc + s.colisFaits, 0);
  const totalRestants = stats.reduce((acc, s) => acc + s.supportsRestants, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Tableau de bord — Aujourd'hui</h1>

      {/* ── Compteurs ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Supports faits", value: totalSupportsFaits, icon: CheckCircle, color: "bg-green-500" },
          { label: "Colis prélevés", value: totalColisFaits,    icon: Package,      color: "bg-blue-500"  },
          { label: "Restants",       value: totalRestants,       icon: BarChart3,    color: "bg-orange-500"},
          { label: "Manquants",      value: manquants.length,    icon: AlertTriangle,color: "bg-red-500"   },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 shadow-sm">
            <div className={`${color} rounded-xl p-3 text-white`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">{loading ? "…" : value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tableau stats par préparateur (F-SUP-08) ──────────── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-200">
          <Users className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Statistiques par préparateur</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="text-left px-6 py-3 font-semibold">Préparateur</th>
                <th className="text-center px-6 py-3 font-semibold">Code</th>
                <th className="text-center px-6 py-3 font-semibold">Supports faits</th>
                <th className="text-center px-6 py-3 font-semibold">Colis faits</th>
                <th className="text-center px-6 py-3 font-semibold">Restants</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">Chargement…</td>
                </tr>
              ) : stats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">Aucun préparateur</td>
                </tr>
              ) : (
                <>
                  {stats.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium text-gray-900">{s.prenom} {s.nom}</td>
                      <td className="px-6 py-3 text-center font-mono text-gray-600">{s.codePreparateur}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">
                          {s.supportsFaits}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <span className="bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full">
                          {s.colisFaits}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <span className={`font-bold px-2 py-0.5 rounded-full ${
                          s.supportsRestants > 0
                            ? "bg-orange-100 text-orange-800"
                            : "bg-gray-100 text-gray-500"
                        }`}>
                          {s.supportsRestants}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {/* Total row */}
                  <tr className="bg-gray-800 text-white font-bold">
                    <td className="px-6 py-3" colSpan={2}>Total</td>
                    <td className="px-6 py-3 text-center">{totalSupportsFaits}</td>
                    <td className="px-6 py-3 text-center">{totalColisFaits}</td>
                    <td className="px-6 py-3 text-center">{totalRestants}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Manquants du jour ─────────────────────────────────── */}
      {manquants.length > 0 && (
        <div className="bg-white rounded-xl border border-red-200 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-red-200 bg-red-50">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h2 className="text-lg font-semibold text-red-800">
              Colis manquants ({manquants.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left px-6 py-2 text-gray-600">Produit</th>
                  <th className="text-center px-6 py-2 text-gray-600">Qté manquante</th>
                </tr>
              </thead>
              <tbody>
                {manquants.map((m) => (
                  <tr key={m.codeLigneSupport} className="border-b border-gray-100">
                    <td className="px-6 py-2 text-gray-900">{m.designation}</td>
                    <td className="px-6 py-2 text-center font-bold text-red-600">{m.quantiteManquante}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
