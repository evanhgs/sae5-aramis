import {Clipboard} from "lucide-react";

const AideColisPage = () => {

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

            <div className="grid grid-cols-3 gap-4 mt-8">
                liste des colis validés
            </div>
        </div>

        <div className="flex gap-4 mt-8 pt-6 border-t-2 border-gray-300">
            <button
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-lg px-8 py-4 border-2 border-gray-800 rounded transition-colors"
            >
                ← Reset
            </button>
        </div>
    </div>
    )
}

export default AideColisPage;