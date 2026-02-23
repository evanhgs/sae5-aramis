'use client';
import {AutoRedirect} from "@/lib/auto-redirect";
import {useRouter} from "next/navigation";
import {Package, UserCog} from "lucide-react";

export default function Home() {
    const router = useRouter();

    return (
        <AutoRedirect>
            <div className="min-h-screen bg-[#b8d4e8] dark:bg-gray-600 flex flex-col">
                <div className="w-full bg-[#c8dce8] dark:bg-gray-800 border-b-4 border-[#4a5f7a] py-6 px-6">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-4xl md:text-5xl font-bold text-black mb-2 dark:text-white">
                            Bienvenue sur Aramis
                        </h1>
                        <p className="text-xl md:text-2xl text-gray-800 font-medium dark:text-white">
                            Sélectionnez votre rôle pour vous connecter
                        </p>
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 w-full max-w-4xl">
                        {/* Bouton Préparateur */}
                        <button
                            onClick={() => router.push('/login?role=preparateur')}
                            className="group bg-cyan-50 dark:bg-gray-700 border-4 border-[#4a5f7a] rounded-2xl p-8 md:p-12
                                     hover:bg-cyan-100 dark:hover:bg-gray-600 transition-all hover:scale-105
                                     shadow-lg hover:shadow-2xl min-h-[280px] md:min-h-[320px] flex flex-col items-center justify-center"
                        >
                            <div className="w-24 h-24 md:w-32 md:h-32 bg-amber-200 dark:bg-amber-800 border-4 border-gray-800
                                          rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <Package className="w-12 h-12 md:w-16 md:h-16 text-gray-800 dark:text-white" />
                            </div>
                            <h2 className="text-3xl md:text-4xl font-bold text-black dark:text-white mb-3">
                                Préparateur
                            </h2>
                            <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300">
                                Traitement des commandes
                            </p>
                        </button>

                        {/* Bouton Superviseur */}
                        <button
                            onClick={() => router.push('/login?role=superviseur')}
                            className="group bg-cyan-50 dark:bg-gray-700 border-4 border-[#4a5f7a] rounded-2xl p-8 md:p-12
                                     hover:bg-cyan-100 dark:hover:bg-gray-600 transition-all hover:scale-105
                                     shadow-lg hover:shadow-2xl min-h-[280px] md:min-h-[320px] flex flex-col items-center justify-center"
                        >
                            <div className="w-24 h-24 md:w-32 md:h-32 bg-blue-200 dark:bg-blue-800 border-4 border-gray-800
                                          rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <UserCog className="w-12 h-12 md:w-16 md:h-16 text-gray-800 dark:text-white" />
                            </div>
                            <h2 className="text-3xl md:text-4xl font-bold text-black dark:text-white mb-3">
                                Superviseur
                            </h2>
                            <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300">
                                Gestion et supervision
                            </p>
                        </button>
                    </div>
                </div>
            </div>
        </AutoRedirect>
    );
}