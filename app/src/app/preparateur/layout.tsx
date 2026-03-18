"use client";
import {PreparateurRoutes} from "@/lib/preparateur-routes";
import {LucideLogOut, Package, User} from "lucide-react";
import {useAuth} from "@/lib/auth";

export default function PreparateurLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>
) {
    const { user, logout } = useAuth();
    return (
        <PreparateurRoutes>
            <div className="h-dvh overflow-hidden bg-gray-100 dark:bg-gray-700 flex flex-col">

                <header className="bg-gray-900 text-white border-b-4 border-yellow-400 px-4 md:px-8 py-3 shadow-lg flex-shrink-0">
                    <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

                        {/* Logo + titre */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-400 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Package className="w-6 h-6 text-gray-900" />
                            </div>
                            <div>
                                <p className="text-xs text-yellow-400 font-semibold uppercase tracking-wide leading-none">Aramis</p>
                                <h1 className="text-base md:text-lg font-bold text-white leading-tight">
                                    Préparateur <span className="font-mono text-yellow-400">{user?.codePreparateur}</span>
                                </h1>
                            </div>
                        </div>

                        {/* Nom utilisateur */}
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0">
                                <User className="w-4 h-4 text-gray-300" />
                            </div>
                            <span className="text-sm text-gray-300 hidden sm:block">
                                {user?.prenom} {user?.nom}
                            </span>
                        </div>

                        {/* Déconnexion */}
                        <button
                            type="button"
                            onClick={() => logout()}
                            className="flex items-center gap-2 text-gray-300 hover:text-white hover:bg-gray-700
                                       px-3 py-2 rounded-lg transition-colors text-sm cursor-pointer"
                        >
                            <LucideLogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">Déconnexion</span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 min-h-0 max-w-7xl w-full mx-auto p-2 md:p-6 overflow-hidden">
                    {children}
                </main>

                {/*
                <aside className="fixed right-6 top-32 bg-white dark:bg-black border-2 border-gray-800 rounded p-4 shadow-lg">
                    <h3 className="font-bold text-sm mb-3 underline">Couleur:</h3>
                    <ul className="text-sm space-y-2">
                        <li className="flex items-center gap-2">
                            <span className="w-4 h-4 bg-red-600 border border-gray-800"></span>
                            Rouge vif → Retour
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-4 h-4 bg-yellow-400 border border-gray-800"></span>
                            Jaune citron
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-4 h-4 bg-orange-500 border border-gray-800"></span>
                            Orange éclatant → Colis
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-4 h-4 bg-blue-400 border border-gray-800"></span>
                            Bleu électrique → Bouton/Adresse
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-4 h-4 bg-green-500 border border-gray-800"></span>
                            Vert pomme → Valider
                        </li>
                    </ul>
                </aside>
                */}
            </div>
        </PreparateurRoutes>
    )
}
