"use client";
import { Package, Upload, UserCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Support = {
  codeSupport: number;
  numeroSupport: string | null;
  statut: string;
  typeContenant: string;
  dateCreation: string;
  dateDebutPreparation: string | null;
  dateFinPreparation: string | null;
  commande?: { numeroCommande: string | null; codeClient: string } | null;
  preparateur?: { id: number; nom: string; prenom: string; codePreparateur: string } | null;
};

type User = { id: number; nom: string; prenom: string; codePreparateur: string };

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`,
  };
}

const STATUT_STYLE: Record<string, string> = {
  EN_ATTENTE: "bg-yellow-100 text-yellow-800",
  EN_COURS:   "bg-orange-100 text-orange-800",
  TERMINE:    "bg-green-100 text-green-800",
  EXPEDIE:    "bg-blue-100 text-blue-800",
};

const STATUT_LABEL: Record<string, string> = {
  EN_ATTENTE: "En attente",
  EN_COURS:   "En cours",
  TERMINE:    "Terminé",
  EXPEDIE:    "Expédié",
};

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

type ImportSummary = {
  supports: number;
  lignes: number;
  produits: number;
  emplacements: number;
};

export default function SupportsPage() {
  const [supports, setSupports] = useState<Support[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignSupport, setAssignSupport] = useState<Support | null>(null);
  const [selectedPrep, setSelectedPrep] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("tous");

  // Import CSV state
  const [showImport, setShowImport] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<"PALETTE" | "COMBI">("PALETTE");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAll = async () => {
    const [sRes, uRes] = await Promise.all([
      fetch("/api/supports", { headers: getHeaders() }),
      fetch("/api/users", { headers: getHeaders() }),
    ]);
    const s = await sRes.json();
    const u = await uRes.json();
    if (Array.isArray(s)) setSupports(s);
    if (Array.isArray(u)) setUsers(u.filter((x: User & { roleUtilisateur: string }) => x.roleUtilisateur === "PREPARATEUR"));
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAssign = async () => {
    if (!assignSupport || !selectedPrep) return;
    setSaving(true);
    await fetch(`/api/supports/${assignSupport.codeSupport}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({
        codePreparateur: Number.parseInt(selectedPrep, 10),
        statut: "EN_COURS",
        dateDebutPreparation: new Date().toISOString(),
      }),
    });
    setAssignSupport(null);
    setSaving(false);
    fetchAll();
  };

  const handleImport = async () => {
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);
    setImportError(null);

    const formData = new FormData();
    formData.append("file", importFile);
    formData.append("typeContenant", importType);

    const res = await fetch("/api/supports/import", {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
      body: formData,
    });

    const data = await res.json();
    setImporting(false);

    if (!res.ok) {
      setImportError(data.error ?? "Erreur inconnue");
      return;
    }

    setImportResult(data.summary as ImportSummary);
    setImportFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    fetchAll();
  };

  const filteredSupports = supports.filter((s) =>
    filter === "tous" ? true : s.statut === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Supports</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => { setShowImport(true); setImportResult(null); setImportError(null); }}
            className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white
                       text-sm font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            <Upload className="w-4 h-4" />
            Importer CSV
          </button>
          <div className="w-px h-5 bg-gray-300" />
          {["tous", "EN_ATTENTE", "EN_COURS", "TERMINE"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-gray-800 text-white"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {f === "tous" ? "Tous" : STATUT_LABEL[f]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Modal import CSV ───────────────────────────────────────── */}
      {showImport && (
        <Modal title="Importer des supports (CSV)" onClose={() => setShowImport(false)}>
          <div className="space-y-4">
            <p className="text-xs text-gray-500">
              Format attendu : fichier tabulé exporté du WMS avec les colonnes{" "}
              <span className="font-mono">N° Support | Cliliv | Nomcli | ITM 8 | Désignation | Nb Colis | Z | All | Dpl | Niv</span>
            </p>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type de contenant
              </label>
              <div className="flex gap-2">
                {(["PALETTE", "COMBI"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setImportType(t)}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-colors ${
                      importType === t
                        ? "bg-gray-800 text-white border-gray-800"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fichier CSV
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.tsv"
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-gray-700 border border-gray-300 rounded-lg
                           cursor-pointer bg-gray-50 p-2 focus:outline-none"
              />
            </div>

            {importError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                {importError}
              </p>
            )}

            {importResult && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800 space-y-1">
                <p className="font-bold">Import réussi ✓</p>
                <p>{importResult.supports} support(s) créé(s)</p>
                <p>{importResult.lignes} ligne(s) créée(s)</p>
                <p>{importResult.produits} produit(s) créé(s)</p>
                <p>{importResult.emplacements} emplacement(s) créé(s)</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-50"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={!importFile || importing}
                onClick={handleImport}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded-xl
                           disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {importing ? (
                  <span className="animate-spin">⏳</span>
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {importing ? "Import…" : "Importer"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="text-left px-6 py-3">N° Support</th>
                <th className="text-left px-6 py-3">Commande</th>
                <th className="text-center px-6 py-3">Type</th>
                <th className="text-center px-6 py-3">Statut</th>
                <th className="text-left px-6 py-3">Préparateur</th>
                <th className="text-center px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Chargement…</td></tr>
              ) : filteredSupports.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Aucun support</td></tr>
              ) : filteredSupports.map((s) => (
                <tr key={s.codeSupport} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono font-bold text-gray-700">
                    {s.numeroSupport ?? `#${s.codeSupport}`}
                  </td>
                  <td className="px-6 py-3 text-gray-600 text-xs">
                    {s.commande?.numeroCommande ?? "—"}
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      s.typeContenant === "PALETTE"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-red-100 text-red-800"
                    }`}>
                      {s.typeContenant}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUT_STYLE[s.statut] ?? "bg-gray-100 text-gray-700"}`}>
                      {STATUT_LABEL[s.statut] ?? s.statut}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-700">
                    {s.preparateur
                      ? `${s.preparateur.prenom} ${s.preparateur.nom} (${s.preparateur.codePreparateur})`
                      : <span className="text-gray-400 italic">Non assigné</span>}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {s.statut === "EN_ATTENTE" && (
                      <button
                        type="button"
                        onClick={() => { setAssignSupport(s); setSelectedPrep(""); }}
                        className="flex items-center gap-1.5 mx-auto bg-blue-600 hover:bg-blue-700
                                   text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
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

      {/* ── Modal assignation (F-SUP-05) ────────────────────── */}
      {assignSupport && (
        <Modal title="Assigner un préparateur" onClose={() => setAssignSupport(null)}>
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <p className="font-bold text-gray-900">{assignSupport.numeroSupport ?? `Support #${assignSupport.codeSupport}`}</p>
              <p className="text-gray-500">{assignSupport.typeContenant}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Préparateur</label>
              <select
                value={selectedPrep}
                onChange={(e) => setSelectedPrep(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— Choisir —</option>
                {users.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.prenom} {u.nom} ({u.codePreparateur})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setAssignSupport(null)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-50">
                Annuler
              </button>
              <button
                type="button"
                disabled={!selectedPrep || saving}
                onClick={handleAssign}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {saving ? "…" : "Assigner"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
