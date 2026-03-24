"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

type Produit = {
  codeProduit: string;
  designation: string;
  hauteurCm: string;
  longueurCm: string;
  largeurCm: string;
  stockDisponible: number;
  zone: string | null;
  allee: number | null;
  numeroEmplacement: number | null;
  niveau: string | null;
};

type FormState = { codeProduit: string; designation: string; hauteurCm: string; longueurCm: string; largeurCm: string; stockDisponible: string; zone: string; allee: string; numeroEmplacement: string; niveau: string };

function getHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` };
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

const EMPTY_FORM: FormState = { codeProduit: "", designation: "", hauteurCm: "", longueurCm: "", largeurCm: "", stockDisponible: "0", zone: "", allee: "", numeroEmplacement: "", niveau: "" };

export default function ProduitsPage() {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editProduit, setEditProduit] = useState<Produit | null>(null);
  const [deleteProduit, setDeleteProduit] = useState<Produit | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const fetchProduits = async () => {
    const res = await fetch("/api/produits", { headers: getHeaders() });
    const d = await res.json();
    if (Array.isArray(d)) setProduits(d);
    setLoading(false);
  };

  useEffect(() => { fetchProduits(); }, []);

  const f = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError("");
    const res = await fetch("/api/produits", { method: "POST", headers: getHeaders(), body: JSON.stringify({ ...form, stockDisponible: Number.parseInt(form.stockDisponible, 10) }) });
    if (res.ok) { setShowCreate(false); fetchProduits(); } else { const d = await res.json(); setError(d.error ?? "Erreur"); }
    setSaving(false);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduit) return;
    setSaving(true); setError("");
    const res = await fetch(`/api/produits/${editProduit.codeProduit}`, { method: "PUT", headers: getHeaders(), body: JSON.stringify({ designation: form.designation, hauteurCm: form.hauteurCm, longueurCm: form.longueurCm, largeurCm: form.largeurCm, stockDisponible: Number.parseInt(form.stockDisponible, 10), zone: form.zone || null, allee: form.allee ? Number(form.allee) : null, numeroEmplacement: form.numeroEmplacement ? Number(form.numeroEmplacement) : null, niveau: form.niveau || null }) });
    if (res.ok) { setEditProduit(null); fetchProduits(); } else { const d = await res.json(); setError(d.error ?? "Erreur"); }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteProduit) return;
    setSaving(true);
    await fetch(`/api/produits/${deleteProduit.codeProduit}`, { method: "DELETE", headers: getHeaders() });
    setDeleteProduit(null); setSaving(false); fetchProduits();
  };

  const DimInput = ({ field, label }: { field: "hauteurCm" | "longueurCm" | "largeurCm"; label: string }) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label} (cm)</label>
      <input type="number" step="0.1" required value={form[field]} onChange={f(field)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
    </div>
  );

  const filtered = produits.filter((p) => p.designation.toLowerCase().includes(search.toLowerCase()) || p.codeProduit.includes(search));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Produits</h1>
        <div className="flex gap-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…"
            className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-52" />
          <button type="button" onClick={() => { setShowCreate(true); setError(""); setForm(EMPTY_FORM); }}
            className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-xl">
            <Plus className="w-4 h-4" /> Nouveau
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Désignation</th>
                <th className="text-center px-4 py-3">H×L×l (cm)</th>
                <th className="text-center px-4 py-3">Emplacement</th>
                <th className="text-center px-4 py-3">Stock</th>
                <th className="text-center px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Chargement…</td></tr>
              ) : filtered.map((p) => (
                <tr key={p.codeProduit} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{p.codeProduit}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px] truncate">{p.designation}</td>
                  <td className="px-4 py-3 text-center text-xs font-mono text-gray-500">{p.hauteurCm}×{p.longueurCm}×{p.largeurCm}</td>
                  <td className="px-4 py-3 text-center text-xs font-mono text-gray-600">
                    {p.zone ? `${p.zone}-${p.allee}-${p.numeroEmplacement}-${p.niveau}` : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-bold text-sm ${p.stockDisponible < 10 ? "text-red-600" : "text-gray-700"}`}>{p.stockDisponible}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button type="button" onClick={() => { setEditProduit(p); setForm({ codeProduit: p.codeProduit, designation: p.designation, hauteurCm: p.hauteurCm, longueurCm: p.longueurCm, largeurCm: p.largeurCm, stockDisponible: String(p.stockDisponible), zone: p.zone ?? "", allee: p.allee != null ? String(p.allee) : "", numeroEmplacement: p.numeroEmplacement != null ? String(p.numeroEmplacement) : "", niveau: p.niveau ?? "" }); setError(""); }}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setDeleteProduit(p)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <Modal title="Nouveau produit" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <p className="bg-red-100 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</p>}
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Code produit</label>
              <input required value={form.codeProduit} onChange={f("codeProduit")} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Désignation</label>
              <input required value={form.designation} onChange={f("designation")} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div className="grid grid-cols-3 gap-3">
              <DimInput field="hauteurCm" label="Hauteur" />
              <DimInput field="longueurCm" label="Longueur" />
              <DimInput field="largeurCm" label="Largeur" />
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Stock initial</label>
              <input type="number" value={form.stockDisponible} onChange={f("stockDisponible")} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-xl hover:bg-gray-50">Annuler</button>
              <button type="submit" disabled={saving} className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-2 rounded-xl disabled:opacity-50">{saving ? "…" : "Créer"}</button>
            </div>
          </form>
        </Modal>
      )}

      {editProduit && (
        <Modal title="Modifier le produit" onClose={() => setEditProduit(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            {error && <p className="bg-red-100 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</p>}
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Désignation</label>
              <input required value={form.designation} onChange={f("designation")} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div className="grid grid-cols-3 gap-3">
              <DimInput field="hauteurCm" label="Hauteur" />
              <DimInput field="longueurCm" label="Longueur" />
              <DimInput field="largeurCm" label="Largeur" />
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
              <input type="number" value={form.stockDisponible} onChange={f("stockDisponible")} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            {/* Adresse picking */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adresse picking
                <span className="ml-1 text-xs font-normal text-gray-400">(laisser vide pour effacer)</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Zone</label>
                  <input
                    value={form.zone}
                    onChange={f("zone")}
                    placeholder="H"
                    maxLength={1}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Allée</label>
                  <input
                    type="number"
                    min={1}
                    value={form.allee}
                    onChange={f("allee")}
                    placeholder="2"
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Emplacement</label>
                  <input
                    type="number"
                    min={1}
                    value={form.numeroEmplacement}
                    onChange={f("numeroEmplacement")}
                    placeholder="42"
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Niveau</label>
                  <input
                    value={form.niveau}
                    onChange={f("niveau")}
                    placeholder="01"
                    maxLength={2}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditProduit(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-xl hover:bg-gray-50">Annuler</button>
              <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl disabled:opacity-50">{saving ? "…" : "Enregistrer"}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteProduit && (
        <Modal title="Supprimer le produit" onClose={() => setDeleteProduit(null)}>
          <p className="text-gray-700 mb-6">Supprimer <strong>{deleteProduit.designation}</strong> ?</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setDeleteProduit(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-xl hover:bg-gray-50">Annuler</button>
            <button type="button" onClick={handleDelete} disabled={saving} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl disabled:opacity-50">{saving ? "…" : "Supprimer"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
