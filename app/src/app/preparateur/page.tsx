import AideColisPage from "@/app/preparateur/creation-colis/page";
import TraitementPage from "@/app/preparateur/traitement/page";

const pagePreparateur = () => {
    return (
        <div className="h-[calc(100vh-120px)] md:h-[calc(100vh-140px)] flex flex-col lg:flex-row gap-4 md:gap-6 overflow-hidden">
            <div className="flex items-start justify-center w-full lg:w-1/2 h-1/2 lg:h-full overflow-y-auto">
                <TraitementPage/>
            </div>

            <div className="flex items-start justify-center w-full lg:w-1/2 h-1/2 lg:h-full overflow-y-auto">
                <AideColisPage/>
            </div>
        </div>
    )
}

export default pagePreparateur;