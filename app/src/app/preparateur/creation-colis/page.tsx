import {Clipboard} from "lucide-react";

const AideColisPage = () => {

    return (

    <div className="bg-white dark:bg-gray-800 border-4 border-gray-800 rounded-2xl p-6 md:p-10 shadow-lg w-full">
        <div className="flex items-center justify-between mb-6 md:mb-8 pb-4 md:pb-6 border-b-4 border-gray-300 dark:border-gray-600">
            <div className="flex items-center gap-3 md:gap-5">
                <div className="text-3xl md:text-5xl">
                    <Clipboard className="w-10 h-10 md:w-14 md:h-14" />
                </div>
                <h1 className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white">
                    Traitement de commande
                </h1>
            </div>
        </div>

        <div className="space-y-4 md:space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 md:mt-8 min-h-[200px]
                          bg-gray-50 dark:bg-gray-900 rounded-xl p-4 md:p-6 border-2 border-gray-300 dark:border-gray-600">
                <p className="text-lg md:text-xl text-gray-600 dark:text-gray-400 col-span-full text-center">
                    Liste des colis validés
                </p>
            </div>
        </div>

        <div className="flex gap-4 mt-6 md:mt-8 pt-6 border-t-4 border-gray-300 dark:border-gray-600">
            <button
                className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xl md:text-2xl
                         px-8 py-4 md:px-12 md:py-6 border-3 border-red-800 rounded-xl transition-all
                         hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl touch-manipulation
                         min-h-[70px] md:min-h-[80px]"
            >
                ← Reset
            </button>
        </div>
    </div>
    )
}

export default AideColisPage;