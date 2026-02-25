'use client';
import { Package } from "lucide-react";
import {useEffect, useState} from "react";
import {LigneSupportDTO} from "@/types/ligne-suppport"
import {useAuth} from "@/lib/auth";

/**
 * Un traitement de commande c'est un suivi de constitution de support qui contient plusieurs
 * colis et il peut déclarer valide ou manquant et avec une dictée vocale, donc le superviseur attribut un support
 * a son préparateur qui suit la course déjà inscrite, dans notre cas elle sera randomisé pour tester la fonctionnalité
 * de dictée orale et de suivis et d'enregistrement.
 * A noter que sur la db un produit est aussi l'assignation pour un colis
 * Donc une commande peut contenir plusieurs supports qui eux contiennent plusieurs colis, dans la table
 * produit on retrouve ses infos et il est lié a la table emplacement
 */

const TraitementPage = () => {
    const [lignes, setLignes] = useState<LigneSupportDTO[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [supportTermine, setSupportTermine] = useState(false);
    const [supportId, setSupportId] = useState<number | null>(null);
    const { user } = useAuth();

    useEffect(() => {
        const fetchSupport = async () => {
            if (!user?.id) return;

            const res = await fetch(`/api/support/actif?codePreparateur=${user.id}`);
            const data = await res.json();
            setLignes(data);

            // Récupérer l'ID du support depuis la première ligne
            if (data.length > 0 && data[0].codeSupport) {
                setSupportId(data[0].codeSupport);
            }
        };

        fetchSupport();
    }, [user?.id]);

    if (!lignes.length) return (
        <div className="flex items-center justify-center w-full h-full">
            <p className="text-2xl md:text-3xl font-semibold text-gray-600 dark:text-gray-300">
                Aucun colis a récupérer pour le moment, veuillez patienter.
            </p>
        </div>
    );

    const current: LigneSupportDTO  = lignes[currentIndex];

    const updateStatut = async (statut: "TERMINE" | "MANQUANT") => {
        const updated = [...lignes];
        updated[currentIndex].statut = statut;
        setLignes(updated);

        await fetch("/api/support/update-ligne", {
            method: "POST",
            body: JSON.stringify({
                ligneId: current.id,
                statut
            }),
        });

        // vérifier si tout est terminé
        const allDone = updated.every(
            l => l.statut === "TERMINE" || l.statut === "MANQUANT"
        );

        if (allDone) {
            // Terminer le support si on a son ID
            if (supportId) {
                await fetch("/api/support/terminer", {
                    method: "POST",
                    body: JSON.stringify({
                        codeSupportId: supportId
                    })
                });
            }
            setSupportTermine(true);
            return;
        }

        // passer au suivant
        if (currentIndex < lignes.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    if (supportTermine) {
        return (
            <div className="p-8 md:p-12 text-center bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl
                          shadow-lg w-full">
                <h1 className="text-4xl md:text-5xl font-bold text-green-600 dark:text-green-400">
                    Support terminé
                </h1>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-6 md:p-10 shadow-lg w-full">

            <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-8">
                <Package className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0" />
                <div className="min-w-0">
                    <h1 className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white">
                        Produit {currentIndex + 1} / {lignes.length}
                    </h1>
                    <p className="text-lg md:text-xl text-gray-500 dark:text-gray-400 mt-1 truncate">
                        {current.designation}
                    </p>
                </div>
            </div>

            <div className="text-center text-3xl md:text-5xl font-bold bg-blue-100 dark:bg-blue-900
                          text-gray-900 dark:text-white p-8 md:p-12 rounded-xl mb-8 md:mb-10 shadow-inner">
                {current.position.zone} - {current.position.allee} - {current.position.emplacement} - {current.position.niveau}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">

                <button
                    onClick={() => updateStatut("MANQUANT")}
                    className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xl md:text-3xl
                             font-bold px-8 py-6 md:px-12 md:py-8 rounded-xl border-3 border-red-800
                             hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg hover:shadow-xl
                             touch-manipulation min-h-[80px] md:min-h-[100px]"
                >
                    Manquant
                </button>

                <button
                    onClick={() => updateStatut("TERMINE")}
                    className="bg-green-600 hover:bg-green-700 active:bg-green-800 text-white text-xl md:text-3xl
                             font-bold px-8 py-6 md:px-12 md:py-8 rounded-xl border-3 border-green-800
                             hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg hover:shadow-xl
                             touch-manipulation min-h-[80px] md:min-h-[100px]"
                >
                    Valider
                </button>
            </div>
        </div>
    );
};

export default TraitementPage;