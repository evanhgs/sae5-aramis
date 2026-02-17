import {PreparateurRoutes} from "@/lib/preparateur-routes";
import {Package, User} from "lucide-react";

export default function PreparateurLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>
) {
    return (
        <PreparateurRoutes>
            <div className="min-h-screen bg-gray-100 dark:bg-gray-700">

                <header className="bg-white dark:bg-gray-600  border-b-2 border-gray-800 px-6 py-4 shadow-sm">
                    <div className="max-w-7xl mx-auto flex items-center justify-between">

                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-amber-200 dark:bg-amber-800 border-2 border-gray-800 rounded flex items-center justify-center">
                                <Package />
                            </div>
                            <h1 className="text-xl font-bold text-gray-800 dark:text-white">
                                Dashboard préparateur
                            </h1>
                        </div>

                        <div className="w-16 h-16 bg-blue-200 border-2 border-gray-800 rounded-full flex items-center justify-center">
                            <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center text-white text-2xl">
                                <User />
                            </div>
                        </div>
                    </div>
                </header>

                <main className="max-w-7xl mx-auto p-6">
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