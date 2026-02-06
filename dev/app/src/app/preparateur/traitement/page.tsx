'use client';
import {useRouter} from "next/navigation";
import {Clipboard} from "lucide-react";

const TraitementPage = () => {
    const router = useRouter();

    return (
        <div className="bg-white dark:bg-gray-800 border-2 border-gray-800 rounded-lg p-8 shadow-lg">
            <div className="flex items-center justify-between mb-8 pb-4 border-b-2 border-gray-300">
                <div className="flex items-center gap-3">
                    <div className="text-4xl">
                        <Clipboard />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Traitement de commande
                    </h1>
                </div>
            </div>

            <div className="space-y-6">
                <div className="bg-blue-100 border-2 border-blue-400 rounded-lg p-6">
                    <p className="text-xl text-gray-800">
                        Interface de traitement des commandes en développement...
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-8">
                    <div className="bg-gray-50 dark:bg-gray-600 border-2 border-gray-800 rounded p-4 text-center">
                        <p className="font-bold text-sm mb-2 dark:text-white">Commandes en attente</p>
                        <p className="text-3xl font-bold text-orange-500">12</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-600  border-2 border-gray-800 rounded p-4 text-center">
                        <p className="font-bold dark:bg-gray-600 dark:text-white text-sm mb-2">En cours</p>
                        <p className="text-3xl font-bold text-cyan-500">3</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-600  border-2 border-gray-800 rounded p-4 text-center">
                        <p className="font-bold text-sm mb-2 dark:text-white">Terminées</p>
                        <p className="text-3xl font-bold text-green-500">45</p>
                    </div>
                </div>
            </div>

            <div className="flex gap-4 mt-8 pt-6 border-t-2 border-gray-300">
                <button
                    onClick={() => router.back()}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-lg px-8 py-4 border-2 border-gray-800 rounded transition-colors"
                >
                    ← Retour
                </button>
            </div>
        </div>
    )
}

export default TraitementPage;