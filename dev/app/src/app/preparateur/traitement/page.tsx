'use client';
import {useRouter} from "next/navigation";
import {Package} from "lucide-react";

const TraitementPage = () => {
    const router = useRouter();

    return (
        <div className="bg-white dark:bg-gray-800 border-2 border-gray-800 rounded-lg p-8 shadow-lg">
            {/* En-tête */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b-2 border-gray-300">
                <div className="flex items-center gap-3">
                    <div className="text-4xl">
                        <Package size={64}/>
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Colis n°1 / 5 colis
                        </h1>
                        <p className="text-lg text-gray-600 dark:text-white">
                            Support n°2 / 3 supports
                        </p>
                    </div>
                </div>
            </div>

            {/* Visualisation du colis */}
            <div className="mb-8">
                <div className="bg-amber-50 dark:bg-gray-600 border-2 border-gray-800 rounded-lg p-8 flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-8xl mb-4 flex justify-center">
                            <Package size={128}/>
                        </div>
                        <p className="text-xl font-bold text-gray-800 dark:text-white">
                            Colis en cours de préparation
                        </p>
                    </div>
                </div>
            </div>

            {/* Tableau d'informations */}
            <div className="mb-8">
                <table className="w-full border-2 border-gray-800">
                    <thead>
                    <tr className="bg-gray-200 border-b-2 border-gray-800 dark:bg-gray-700">
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">Zone</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">Allée</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">Empl.</th>
                        <th className="px-4 py-3 font-bold">Niv.</th>
                    </tr>
                    </thead>
                    <tbody>
                    <tr className="text-center border-b border-gray-300 dark:bg-gray-700">
                        <td className="border-r-2 border-gray-800 px-4 py-3">A</td>
                        <td className="border-r-2 border-gray-800 px-4 py-3">12</td>
                        <td className="border-r-2 border-gray-800 px-4 py-3">05</td>
                        <td className="px-4 py-3">2</td>
                    </tr>
                    </tbody>
                </table>
            </div>

            {/* Boutons d'action */}
            <div className="flex justify-between items-center gap-4">
                <button
                    onClick={() => router.back()}
                    className="bg-red-600 hover:bg-red-700 dark:text-white text-black font-bold text-xl px-12 py-6 border-2 border-gray-800 rounded transition-all hover:scale-105"
                >
                    Retour
                </button>

                <button
                    className="bg-cyan-400 hover:bg-cyan-500 dark:text-white text-black font-bold text-xl px-12 py-6 border-2 border-gray-800 rounded transition-all hover:scale-105"
                >
                    Manquant
                </button>

                <button
                    className="bg-green-500 hover:bg-green-600 dark:text-white text-black font-bold text-xl px-12 py-6 border-2 border-gray-800 rounded transition-all hover:scale-105"
                >
                    Valider →
                </button>
            </div>
        </div>
    )
}

export default TraitementPage;