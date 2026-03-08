"use client";
import { useAuth } from "@/lib/auth";
import { SuperviseurRoutes } from "@/lib/superviseur-routes";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/superviseur/suivi",     label: "Suivi",        icon: BarChart3       },
  { href: "/superviseur/users",     label: "Utilisateurs", icon: Users           },
  { href: "/superviseur/supports",  label: "Supports",     icon: Package         },
  { href: "/superviseur/commandes", label: "Commandes",    icon: ShoppingCart    },
  { href: "/superviseur/produits",  label: "Produits",     icon: Settings        },
  { href: "/superviseur/colis",     label: "Manquants",    icon: AlertTriangle   },
];

export default function SuperviseurLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <SuperviseurRoutes>
      <div className="min-h-screen bg-gray-100 flex flex-col">

        {/* ── Header ──────────────────────────────────────────────── */}
        <header className="bg-gray-900 text-white shadow-lg flex-shrink-0">
          <div className="max-w-screen-2xl mx-auto px-4 flex items-center justify-between h-14">
            {/* Logo */}
            <div className="flex items-center gap-2 font-bold text-lg tracking-wide">
              <ClipboardList className="w-6 h-6 text-yellow-400" />
              <span className="text-yellow-400">ARAMIS</span>
              <span className="text-gray-400 font-normal text-sm hidden sm:inline">— Supervision</span>
            </div>

            {/* Nav — desktop */}
            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                      ${active
                        ? "bg-yellow-400 text-gray-900"
                        : "text-gray-300 hover:bg-gray-700 hover:text-white"
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>

            {/* User + logout */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-400 hidden sm:block">
                {user?.prenom} {user?.nom}
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white
                           hover:bg-gray-700 px-3 py-2 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </div>
          </div>

          {/* Nav — mobile (scroll horizontal) */}
          <nav className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2 scrollbar-hide">
            {NAV_LINKS.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                    ${active
                      ? "bg-yellow-400 text-gray-900"
                      : "text-gray-300 hover:bg-gray-700"
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </header>

        {/* ── Content ─────────────────────────────────────────────── */}
        <main className="flex-1 max-w-screen-2xl w-full mx-auto px-4 py-6">
          {children}
        </main>
      </div>
    </SuperviseurRoutes>
  );
}
