import { useAuth } from "@/lib/auth";
import { AxiosError } from "axios";
import React from "react";
import {Eye, EyeClosed, ArrowLeft} from "lucide-react";
import {useRouter} from "next/navigation";

type LoginFormProps = {
    role: string;
    onSuccess: () => void;
};

export const LoginForm = ({ role, onSuccess }: LoginFormProps) => {
    const router = useRouter();
    const [loginValue, setLoginValue] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [errors, setErrors] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [showPassword, setShowPassword] = React.useState(false);

    const isSuperviseur = role === 'superviseur';
    const { loginSuperviseur, loginPreparateur } = useAuth();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors('');
        setLoading(true);

        if (isSuperviseur) {
            try {
                await loginSuperviseur(loginValue, password);
                onSuccess();
            } catch (error) {
                if (error instanceof AxiosError) {
                    setErrors(error.response?.data?.message || 'Erreur de connexion');
                } else {
                    setErrors('Erreur serveur');
                }
            } finally {
                setLoading(false);
            }
        } else {
            try {
                await loginPreparateur(loginValue);
                onSuccess();
            } catch (error) {
                if (error instanceof AxiosError) {
                    setErrors(error.response?.data?.message || 'Erreur de connexion');
                } else {
                    setErrors('Erreur serveur');
                }
            } finally {
                setLoading(false);
            }
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 md:p-6">
            <form
                onSubmit={handleLogin}
                className="bg-cyan-50 dark:bg-gray-700 border-4 border-[#4a5f7a] rounded-2xl p-8 md:p-12
                         w-full max-w-md md:max-w-2xl shadow-2xl"
            >
                {/* Bouton retour */}
                <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="mb-6 flex items-center gap-2 text-gray-700 dark:text-gray-300 hover:text-black
                             dark:hover:text-white transition-colors text-lg md:text-xl font-medium"
                >
                    <ArrowLeft className="w-6 h-6 md:w-7 md:h-7" />
                    Retour
                </button>

                <h1 className="text-3xl md:text-4xl font-bold text-black mb-3 dark:text-white">
                    Connexion {isSuperviseur ? 'Superviseur' : 'Préparateur'}
                </h1>

                <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-8">
                    {isSuperviseur
                        ? 'Entrez vos identifiants de superviseur'
                        : 'Entrez votre code préparateur'}
                </p>

                {errors && (
                    <div className="bg-red-500 text-white px-5 py-4 rounded-lg mb-6 text-center text-lg md:text-xl font-medium">
                        {errors}
                    </div>
                )}

                <div className="mb-6">
                    <label
                        htmlFor="login"
                        className="block text-xl md:text-2xl font-semibold text-black mb-3 dark:text-white"
                    >
                        {isSuperviseur ? 'Code superviseur' : 'Code préparateur'}
                    </label>
                    <input
                        id="login"
                        type="text"
                        placeholder={isSuperviseur ? 'Code superviseur' : 'Code préparateur'}
                        value={loginValue}
                        onChange={(e) => setLoginValue(e.target.value)}
                        className="w-full px-5 py-4 md:px-6 md:py-5 text-xl md:text-2xl bg-cyan-400 dark:bg-cyan-800
                                 dark:text-white border-3 border-[#4a5f7a] rounded-xl text-black
                                 placeholder-cyan-700 dark:placeholder-cyan-400 focus:outline-none
                                 focus:border-[#2a4f6a] focus:ring-4 focus:ring-[#4a5f7a]/30 transition-all"
                        required
                        autoFocus
                    />
                </div>

                {isSuperviseur && (
                    <div className="mb-8">
                        <label
                            htmlFor="password"
                            className="block text-xl md:text-2xl font-semibold text-black mb-3 dark:text-white"
                        >
                            Mot de passe
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Mot de passe"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-5 py-4 md:px-6 md:py-5 pr-16 md:pr-20 text-xl md:text-2xl
                                         bg-cyan-400 dark:bg-cyan-800 dark:text-white border-3 border-[#4a5f7a]
                                         rounded-xl text-black placeholder-cyan-700 dark:placeholder-cyan-400
                                         focus:outline-none focus:border-[#2a4f6a] focus:ring-4
                                         focus:ring-[#4a5f7a]/30 transition-all"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 md:right-5 top-1/2 -translate-y-1/2 text-gray-700
                                         dark:text-gray-300 hover:text-black dark:hover:text-white
                                         transition-colors p-2 md:p-3 rounded-lg hover:bg-cyan-500/20"
                                aria-label="Afficher/masquer le mot de passe"
                            >
                                {showPassword ? <Eye className="w-6 h-6 md:w-7 md:h-7" /> : <EyeClosed className="w-6 h-6 md:w-7 md:h-7" />}
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-4 mt-8">
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full px-8 py-5 md:px-10 md:py-6 bg-[#00cc00] hover:bg-[#00b300]
                                 dark:bg-green-700 dark:hover:bg-green-600 text-black dark:text-white
                                 font-bold text-xl md:text-2xl border-3 border-[#009900] rounded-xl
                                 transition-all disabled:bg-[#88cc88] disabled:cursor-not-allowed
                                 shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {loading ? 'Connexion en cours...' : 'Se connecter'}
                    </button>
                </div>
            </form>
        </div>
    )
}