"use client";
import {
  AlertTriangle,
  BarChart3,
  Package,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

function getHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` };
}

const MODULES = [
  {
    href: "/superviseur/suivi",
    label: "Suivi & Statistiques",
    description: "Tableau de bord en temps réel, activité par préparateur",
    icon: BarChart3,
    color: "bg-blue-500",
    hoverColor: "hover:border-blue-400",
  },
  {
    href: "/superviseur/users",
    label: "Utilisateurs",
    description: "Gérer les préparateurs et superviseurs (CRUD)",
    icon: Users,
    color: "bg-purple-500",
    hoverColor: "hover:border-purple-400",
  },
  {
    href: "/superviseur/supports",
    label: "Supports",
    description: "Créer, modifier et assigner les supports de préparation",
    icon: Package,
    color: "bg-orange-500",
    hoverColor: "hover:border-orange-400",
  },
  {
    href: "/superviseur/commandes",
    label: "Commandes",
    description: "Consulter et attribuer les commandes aux préparateurs",
    icon: ShoppingCart,
    color: "bg-green-500",
    hoverColor: "hover:border-green-400",
  },
  {
    href: "/superviseur/produits",
    label: "Produits",
    description: "Catalogue produits avec dimensions et adresses picking",
    icon: Settings,
    color: "bg-gray-600",
    hoverColor: "hover:border-gray-400",
  },
  {
    href: "/superviseur/colis",
    label: "Colis manquants",
    description: "Suivre les colis manquants déclarés aujourd'hui",
    icon: AlertTriangle,
    color: "bg-red-500",
    hoverColor: "hover:border-red-400",
  },
];

type QuickStat = { label: string; value: number | string; color: string };

export default function SuperviseurDashboard() {
  const [stats, setStats] = useState<QuickStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/stats", { headers: getHeaders() }).then((r) => r.json()),
      fetch("/api/lignes/manquants", { headers: getHeaders() }).then((r) => r.json()),
    ]).then(([s, m]) => {
      const prepStats = Array.isArray(s) ? s : [];
      const manquants = Array.isArray(m) ? m : [];
      setStats([
        {
          label: "Supports faits aujourd'hui",
          value: prepStats.reduce((acc: number, p: { supportsFaits: number }) => acc + p.supportsFaits, 0),
          color: "text-green-600",
        },
        {
          label: "Colis prélevés",
          value: prepStats.reduce((acc: number, p: { colisFaits: number }) => acc + p.colisFaits, 0),
          color: "text-blue-600",
        },
        {
          label: "Supports restants",
          value: prepStats.reduce((acc: number, p: { supportsRestants: number }) => acc + p.supportsRestants, 0),
          color: "text-orange-600",
        },
        {
          label: "Manquants",
          value: manquants.length,
          color: manquants.length > 0 ? "text-red-600" : "text-gray-400",
        },
      ]);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-sm text-gray-500 mt-1">Bienvenue dans l'espace de supervision Aramis</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-20" />
            ))
          : stats.map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <p className={`text-3xl font-bold ${color}`}>{value}</p>
                <p className="text-sm text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
      </div>

      {/* Module cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MODULES.map(({ href, label, description, icon: Icon, color, hoverColor }) => (
          <Link
            key={href}
            href={href}
            className={`bg-white rounded-xl border-2 border-gray-200 ${hoverColor} p-6 shadow-sm
                        transition-all hover:shadow-md hover:-translate-y-0.5 flex items-start gap-4`}
          >
            <div className={`${color} rounded-xl p-3 text-white flex-shrink-0`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">{label}</p>
              <p className="text-sm text-gray-500 mt-0.5">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
