'use client';
import { Package } from "lucide-react";
import { useState } from "react";

/**
 * Un traitement de commande c'est un suivi de constitution de support qui contient plusieurs
 * colis et il peut déclarer valide ou manquant et avec une dictée vocale, donc le superviseur attribut un support
 * a son préparateur qui suit la course déjà inscrite, dans notre cas elle sera randomisé pour tester la fonctionnalité
 * de dictée orale et de suivis et d'enregistrement.
 */

const TraitementPage = () => {
    const colis = [
        { numero: "001", position: { zone: "H", allee: "004", emplacement: "0101", niveau: "00" } },
        { numero: "002", position: { zone: "F", allee: "002", emplacement: "0201", niveau: "00" } },
        { numero: "003", position: { zone: "G", allee: "001", emplacement: "0001", niveau: "01" } },
    ];

    const [currentIndex, setCurrentIndex] = useState(0);

    // Colis actuel
    const currentColis = colis[currentIndex];
    // Colis précédent (ou dernier si on est au début)
    const previousColis = colis[currentIndex > 0 ? currentIndex - 1 : colis.length - 1];
    // Colis suivant (ou premier si on est à la fin)
    const nextColis = colis[currentIndex < colis.length - 1 ? currentIndex + 1 : 0];

    const handleValidate = () => {
        // Passer au colis suivant
        if (currentIndex < colis.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
            // Retour au début ou action de fin
            setCurrentIndex(0);
        }
    };

    const handleScroll = (e: React.WheelEvent) => {
        if (e.deltaY > 0) {
            // Scroll vers le bas = colis suivant
            setCurrentIndex((prev) => (prev < colis.length - 1 ? prev + 1 : prev));
        } else {
            // Scroll vers le haut = colis précédent
            setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 border-2 border-gray-800 rounded-lg p-8 shadow-lg">
            {/* En-tête */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b-2 border-gray-300">
                <div className="flex items-center gap-3">
                    <div className="text-2xl">
                        <Package size={64} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Colis n°{currentIndex + 1} / {colis.length} colis
                        </h1>
                        <p className="text-lg text-gray-600 dark:text-white">
                            Support n°2 / 3 supports
                        </p>
                    </div>
                </div>
            </div>

            <div
                className="mb-8 flex justify-center h-full"
                onWheel={handleScroll}
            >
                <table className="w-full border-2 border-gray-800">
                    {/* Précédent */}
                    <thead>
                    <tr className="bg-gray-200 border-b-2 border-gray-800 dark:bg-gray-700 opacity-50">
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{previousColis.position.zone}</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{previousColis.position.allee}</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{previousColis.position.emplacement}</th>
                        <th className="px-4 py-3 font-bold">{previousColis.position.niveau}</th>
                    </tr>
                    </thead>

                    {/* Actuel */}
                    <tbody>
                    <tr className="text-center border-b border-gray-300 dark:bg-gray-700 bg-blue-100">
                        <td className="border-r-2 border-gray-800 px-4 py-3 font-bold text-xl">{currentColis.position.zone}</td>
                        <td className="border-r-2 border-gray-800 px-4 py-3 font-bold text-xl">{currentColis.position.allee}</td>
                        <td className="border-r-2 border-gray-800 px-4 py-3 font-bold text-xl">{currentColis.position.emplacement}</td>
                        <td className="px-4 py-3 font-bold text-xl">{currentColis.position.niveau}</td>
                    </tr>
                    </tbody>

                    {/* Suivant */}
                    <tfoot>
                    <tr className="bg-gray-200 border-b-2 border-gray-800 dark:bg-gray-700 opacity-50">
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{nextColis.position.zone}</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{nextColis.position.allee}</th>
                        <th className="border-r-2 border-gray-800 px-4 py-3 font-bold">{nextColis.position.emplacement}</th>
                        <th className="px-4 py-3 font-bold">{nextColis.position.niveau}</th>
                    </tr>
                    </tfoot>
                </table>
            </div>

            {/* Boutons d'action */}
            <div className="flex justify-between items-center gap-4">
                <button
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
                    onClick={handleValidate}
                    className="bg-green-500 hover:bg-green-600 dark:text-white text-black font-bold text-xl px-12 py-6 border-2 border-gray-800 rounded transition-all hover:scale-105"
                >
                    Valider →
                </button>
            </div>
        </div>
    );
};

export default TraitementPage;