'use client';
import {useAuth} from "@/lib/auth";
import {useRouter} from "next/navigation";
import {Clipboard, Package} from "lucide-react";

const pagePreparateur = () => {
    const {user} = useAuth();
    const router = useRouter();

    return (
        <div className="dark:bg-gray-800 border-2 border-gray-500 rounded-lg p-8 shadow-lg max-w-4xl mx-auto mt-8">
            <div className="mb-8 text-center">
                <p className="text-2xl font-bold text-gray-800 mb-2">
                    Bonjour préparateur {user?.prenom} {user?.nom}
                </p>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
                    Que désirez-vous faire ?
                </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button
                    onClick={() => router.push("/preparateur/traitement")}
                    className="group relative bg-cyan-400 hover:bg-cyan-500 dark:bg-blue-600 dark:hover:bg-blue-500 border-4 border-gray-800 rounded-lg p-8 transition-all hover:scale-105 hover:shadow-2xl"
                >
                    <div className="text-center">
                        <div className="text-6xl mb-4 flex justify-center">
                            <Clipboard size={64}/>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Traitement de commande
                        </h2>
                        <p className="mt-2 text-gray-800 dark:text-white">
                            Gérer les commandes en cours
                        </p>
                    </div>
                    <div className="absolute bottom-4 right-4 text-gray-900 text-3xl group-hover:translate-x-1 transition-transform dark:text-white">
                        →
                    </div>
                </button>

                <button
                    onClick={() => router.push("/preparateur/creation-colis")}
                    className="group relative bg-orange-500 hover:bg-orange-600 border-4 border-gray-800 rounded-lg p-8 transition-all hover:scale-105 hover:shadow-2xl"
                >
                    <div className="text-center">
                        <div className="text-6xl mb-4 flex justify-center">
                            <Package size={64}/>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Aide à la création de colis
                        </h2>
                        <p className="mt-2 text-gray-900 dark:text-white">
                            Assistant de conditionnement
                        </p>
                    </div>
                    <div className="absolute bottom-4 right-4 text-gray-900  text-3xl group-hover:translate-x-1 transition-transform dark:text-white">
                        →
                    </div>
                </button>
            </div>

            <div className="mt-8 text-center">
                <button
                    onClick={() => router.push("/logout")}
                    className="bg-red-600 hover:bg-red-700 text-black dark:text-white font-bold text-lg px-8 py-3 border-2 border-gray-800 rounded-lg transition-colors"
                >
                    ← Se déconnecter
                </button>
            </div>
        </div>
    )
}

export default pagePreparateur;