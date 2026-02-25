'use client';
import {Clipboard, PackageCheck, Calendar, Hash} from "lucide-react";
import {useEffect, useState} from "react";
import {useAuth} from "@/lib/auth";
import {SupportRequest} from "@/types/support";

const AideColisPage = () => {
    const [supports, setSupports] = useState<SupportRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        const fetchHistory = async () => {
            if (!user?.id) return;
            try {
                const res = await fetch(`/api/supports?codePreparateur=${user.id}&statut=TERMINE`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setSupports(data);
                }
            } catch (error) {
                console.error("Erreur lors de la récupération de l'historique:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
        
        // Rafraîchir l'historique toutes les 10 secondes pour voir les nouveaux supports terminés
        const interval = setInterval(fetchHistory, 10000);
        return () => clearInterval(interval);
    }, [user?.id]);

    return (

    <div className="bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-6 md:p-10 shadow-lg w-full">
        <div className="flex items-center justify-between mb-6 md:mb-8 pb-4 md:pb-6 border-b-4 border-gray-300 dark:border-gray-600">
            <div className="flex items-center gap-3 md:gap-5">
                <div className="text-3xl md:text-5xl">
                    <Clipboard className="w-10 h-10 md:w-14 md:h-14" />
                </div>
                <h1 className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white">
                    Historique des supports
                </h1>
            </div>
            <div className="flex gap-4 border-gray-300 dark:border-gray-600">
                <button
                    onClick={() => window.history.back()}
                    className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-bold text-xl md:text-2xl
                         px-8 py-4 md:px-12 md:py-6 border-3 border-gray-800 rounded-xl transition-all
                         hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl touch-manipulation
                         min-h-[70px] md:min-h-[80px]"
                >
                    ← Retour
                </button>
            </div>
        </div>

        <div className="space-y-4 md:space-y-6">
            <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-4 md:p-6 border-2 border-gray-300 dark:border-gray-600 min-h-[400px]">
                <h2 className="text-xl md:text-2xl font-bold mb-6 text-gray-800 dark:text-gray-200 border-b-2 border-gray-200 dark:border-gray-700 pb-2">
                    Derniers supports validés
                </h2>


                {loading ? (
                    <div className="flex justify-center items-center h-40">
                        <p className="text-lg text-gray-500 animate-pulse">Chargement de l'historique...</p>
                    </div>
                ) : supports.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                        <PackageCheck className="w-16 h-16 mb-4 opacity-20" />
                        <p className="text-xl">Aucun support terminé pour le moment.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4">
                        {supports.map((support) => (
                            <div key={support.codeSupport} 
                                 className="bg-white dark:bg-gray-800 p-4 rounded-lg border-2 border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full">
                                        <PackageCheck className="w-6 h-6 text-green-600 dark:text-green-400" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Hash className="w-4 h-4 text-gray-400" />
                                            <span className="font-bold text-lg dark:text-white">
                                                {support.numeroSupport || `Support #${support.codeSupport}`}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                            <Calendar className="w-4 h-4" />
                                            <span>
                                                Terminé le {support.dateFinPreparation ? new Date(support.dateFinPreparation).toLocaleString('fr-FR') : 'Date inconnue'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center">
                                    <span className="bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 text-xs font-bold px-3 py-1 rounded-full border border-green-200 dark:border-green-800">
                                        VALIDÉ
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    </div>
    )
}

export default AideColisPage;