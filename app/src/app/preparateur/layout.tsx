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
            <div className="min-h-screen bg-gray-100 dark:bg-gray-700">

                <header className="bg-white dark:bg-gray-600 border-b-4 border-gray-800 px-4 md:px-8 py-5 md:py-6 shadow-sm">
                    <div className="max-w-7xl mx-auto flex items-center justify-between">

                        <div className="flex items-center gap-3 md:gap-5">
                            <div className="w-14 h-14 md:w-16 md:h-16 bg-amber-200 dark:bg-amber-800 border-3 border-gray-800
                                          rounded-lg flex items-center justify-center">
                                <Package className="w-7 h-7 md:w-9 md:h-9" />
                            </div>
                            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-800 dark:text-white">
                                Dashboard préparateur -{user?.codePreparateur}-
                            </h1>
                        </div>

                        <div className="w-14 h-14 md:w-20 md:h-20 border-gray-800 rounded-full
                                      flex items-center justify-center">
                            <div className="w-10 h-10 md:w-14 md:h-14 bg-gray-800 rounded-full flex items-center justify-center
                                          text-white">
                                <User className="w-5 h-5 md:w-7 md:h-7" />
                                <span>{user?.prenom}</span>
                            </div>

                        </div>
                        <div className="hover:cursor-pointer flex items-center gap-2 md:gap-3 text-gray-600 dark:text-gray-400"
                        onClick={() => logout()}>
                            <LucideLogOut />
                            <span>Déconnexion</span>
                        </div>
                    </div>
                </header>

                <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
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