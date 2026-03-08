"use client";
import { Pencil, Plus, Trash2, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";

type User = {
  id: number;
  codePreparateur: string;
  roleUtilisateur: string;
  nom: string;
  prenom: string;
  actif: boolean;
};

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`,
  };
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [form, setForm] = useState({ nom: "", prenom: "", roleUtilisateur: "PREPARATEUR" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchUsers = async () => {
    const res = await fetch("/api/users", { headers: getHeaders() });
    const data = await res.json();
    if (Array.isArray(data)) setUsers(data);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/users", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm({ nom: "", prenom: "", roleUtilisateur: "PREPARATEUR" });
      fetchUsers();
    } else {
      const d = await res.json();
      setError(d.error ?? "Erreur");
    }
    setSaving(false);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSaving(true);
    setError("");
    const res = await fetch(`/api/users/${editUser.codePreparateur}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({ nom: form.nom, prenom: form.prenom, actif: editUser.actif }),
    });
    if (res.ok) {
      setEditUser(null);
      fetchUsers();
    } else {
      const d = await res.json();
      setError(d.error ?? "Erreur");
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    setSaving(true);
    await fetch(`/api/users/${deleteUser.codePreparateur}`, { method: "DELETE", headers: getHeaders() });
    setDeleteUser(null);
    setSaving(false);
    fetchUsers();
  };

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({ nom: u.nom, prenom: u.prenom, roleUtilisateur: u.roleUtilisateur });
    setError("");
  };

  const roleLabel: Record<string, string> = {
    PREPARATEUR: "Préparateur",
    SUPERVISEUR: "Superviseur",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
        <button
          type="button"
          onClick={() => { setShowCreate(true); setError(""); setForm({ nom: "", prenom: "", roleUtilisateur: "PREPARATEUR" }); }}
          className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold
                     px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouvel utilisateur
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="text-left px-6 py-3">Code</th>
                <th className="text-left px-6 py-3">Nom</th>
                <th className="text-left px-6 py-3">Prénom</th>
                <th className="text-left px-6 py-3">Rôle</th>
                <th className="text-center px-6 py-3">Actif</th>
                <th className="text-center px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Chargement…</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono font-bold text-gray-700">{u.codePreparateur}</td>
                  <td className="px-6 py-3 font-medium text-gray-900">{u.nom}</td>
                  <td className="px-6 py-3 text-gray-700">{u.prenom}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      u.roleUtilisateur === "SUPERVISEUR"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-blue-100 text-blue-800"
                    }`}>
                      {roleLabel[u.roleUtilisateur] ?? u.roleUtilisateur}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <UserCheck className={`w-5 h-5 mx-auto ${u.actif ? "text-green-500" : "text-gray-300"}`} />
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteUser(u)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal créer ──────────────────────────────────────── */}
      {showCreate && (
        <Modal title="Nouvel utilisateur" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <p className="bg-red-100 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
              <input
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
              <input
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
              <select
                value={form.roleUtilisateur}
                onChange={(e) => setForm({ ...form, roleUtilisateur: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="PREPARATEUR">Préparateur</option>
                <option value="SUPERVISEUR">Superviseur</option>
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-50">
                Annuler
              </button>
              <button type="submit" disabled={saving}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-2 rounded-xl disabled:opacity-50">
                {saving ? "…" : "Créer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal modifier ────────────────────────────────────── */}
      {editUser && (
        <Modal title="Modifier l'utilisateur" onClose={() => setEditUser(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            {error && <p className="bg-red-100 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
              <input
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
              <input
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditUser(null)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-50">
                Annuler
              </button>
              <button type="submit" disabled={saving}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl disabled:opacity-50">
                {saving ? "…" : "Enregistrer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal supprimer ───────────────────────────────────── */}
      {deleteUser && (
        <Modal title="Supprimer l'utilisateur" onClose={() => setDeleteUser(null)}>
          <p className="text-gray-700 mb-6">
            Confirmer la suppression de <strong>{deleteUser.prenom} {deleteUser.nom}</strong> (code {deleteUser.codePreparateur}) ?
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setDeleteUser(null)}
              className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-xl hover:bg-gray-50">
              Annuler
            </button>
            <button type="button" onClick={handleDelete} disabled={saving}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl disabled:opacity-50">
              {saving ? "…" : "Supprimer"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
