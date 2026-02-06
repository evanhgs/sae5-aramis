import {AutoRedirect} from "@/lib/auto-redirect";
import LoginPage from "@/app/(auth)/login/page";

export default function Home() {
    return (
        <AutoRedirect>
            <div className="min-h-screen bg-[#b8d4e8] dark:bg-gray-600 flex flex-col">
                <div className="w-full bg-[#c8dce8] dark:bg-gray-800 border-b-4 border-[#4a5f7a] py-4 px-6">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-4xl md:text-5xl font-bold text-black mb-2 dark:text-white">
                            Bienvenue sur Aramis
                        </h1>
                        <p className="text-xl md:text-2xl text-gray-800 font-medium dark:text-white">
                            Veuillez vous connecter si ce n'est pas le cas
                        </p>
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center">
                    <LoginPage/>
                </div>
            </div>
        </AutoRedirect>
    );
}