import AideColisPage from "@/app/preparateur/creation-colis/page";
import TraitementPage from "@/app/preparateur/traitement/page";

const pagePreparateur = () => {
    return (
        <div className="h-[calc(100vh-72px)] flex flex-col md:flex-row gap-4 md:gap-6 overflow-hidden">
            {/* Panneau picking — prend toute la largeur en portrait, 55% en paysage */}
            <div className="flex-1 md:flex-[55] min-h-0 overflow-y-auto">
                <TraitementPage/>
            </div>

            {/* Panneau stats/supports — 45% en paysage, caché en portrait si manque de place */}
            <div className="hidden md:flex flex-[45] min-h-0 overflow-y-auto">
                <AideColisPage/>
            </div>
        </div>
    )
}

export default pagePreparateur;