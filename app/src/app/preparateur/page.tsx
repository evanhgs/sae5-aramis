import AideColisPage from "@/app/preparateur/creation-colis/page";
import TraitementPage from "@/app/preparateur/traitement/page";

const pagePreparateur = () => {
    return (
        <div className="h-screen flex flex-col lg:flex-row gap-4 p-4 overflow-hidden">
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