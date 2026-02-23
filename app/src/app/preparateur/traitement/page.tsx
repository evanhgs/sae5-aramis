'use client';
import { Package } from "lucide-react";
import {useEffect, useState} from "react";
import {LigneSupportDTO} from "@/types/ligne-suppport"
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

    useEffect(() => {
        const fetchSupport = async () => {
            const res = await fetch("/api/support/actif");
            const data = await res.json();
            setLignes(data);
        };

        fetchSupport();
    }, []);

    if (!lignes.length) return <div>Chargement...</div>;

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
            await fetch("/api/support/terminer", { method: "POST" });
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
            <div className="p-10 text-center">
                <h1 className="text-4xl font-bold text-green-600">
                    ✅ Support terminé
                </h1>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 border-2 border-gray-800 rounded-lg p-8 shadow-lg">

            <div className="flex items-center gap-4 mb-8">
                <Package size={64} />
                <div>
                    <h1 className="text-3xl font-bold">
                        Produit {currentIndex + 1} / {lignes.length}
                    </h1>
                    <p className="text-gray-500">
                        {current.designation}
                    </p>
                </div>
            </div>

            <div className="text-center text-4xl font-bold bg-blue-100 p-10 rounded mb-10">
                {current.position.zone} - {current.position.allee} - {current.position.emplacement} - {current.position.niveau}
            </div>

            <div className="flex justify-between gap-6">

                <button
                    onClick={() => updateStatut("MANQUANT")}
                    className="bg-red-600 text-white text-2xl px-10 py-6 rounded hover:scale-105 transition"
                >
                    Manquant
                </button>

                <button
                    onClick={() => updateStatut("TERMINE")}
                    className="bg-green-600 text-white text-2xl px-10 py-6 rounded hover:scale-105 transition"
                >
                    Valider
                </button>
            </div>
        </div>
    );
};

export default TraitementPage;