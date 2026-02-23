import { useAuth } from "@/lib/auth";
import { AxiosError } from "axios";
import React from "react";
import {Eye, EyeClosed} from "lucide-react";

type LoginFormProps = {
    onSuccess: () => void;
};

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
    const [loginValue, setLoginValue] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [errors, setErrors] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [showPassword, setShowPassword] = React.useState(false);
    const [isSuperviseur, setIsSuperviseur] = React.useState(false);

    const { loginSuperviseur, loginPreparateur } = useAuth();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors('');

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
        <div className="min-h-screen flex items-center justify-center p-4">
            <form
                onSubmit={handleLogin}
                className="bg-cyan-50 dark:bg-gray-700 border-2 border-[#4a5f7a] rounded-lg p-10 w-full max-w-md"
            >
                <h1 className="text-3xl font-bold text-black mb-8 dark:text-white">
                    Connexion
                </h1>

                {errors && (
                    <div className="bg-red-500 text-white px-4 py-3 rounded mb-4 text-center">
                        {errors}
                    </div>
                )}

                <div className="mb-6">
                    <label
                        htmlFor="login"
                        className="block text-base font-medium text-black mb-2 dark:text-white"
                    >
                        Code préparateur
                    </label>
                    <input
                        id="login"
                        type="text"
                        placeholder="Code préparateur"
                        value={loginValue}
                        onChange={(e) => setLoginValue(e.target.value)}
                        className="w-full px-4 py-3 text-base bg-cyan-400 dark:bg-cyan-800 dark:text-white border-2 border-[#4a5f7a] rounded text-black placeholder-cyan-700 dark:placeholder-cyan-400 focus:outline-none focus:border-[#2a4f6a]"
                        required
                    />
                </div>

                {isSuperviseur && (
                    <div className="mb-6">
                        <label
                            htmlFor="password"
                            className="block text-base font-medium text-black mb-2 dark:text-white"
                        >
                            Mot de Passe
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Mot de Passe"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-3 pr-12 text-base bg-cyan-400 dark:bg-cyan-800 dark:text-white border-2 border-[#4a5f7a] rounded text-black placeholder-cyan-700 dark:placeholder-cyan-400 focus:outline-none focus:border-[#2a4f6a]"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-xl hover:opacity-70 transition-opacity"
                                aria-label="Afficher/masquer le mot de passe"
                            >
                                {showPassword ? <Eye /> : <EyeClosed />}
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex justify-between items-center mt-8">
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-10 py-3 bg-[#00cc00] hover:bg-[#00b300] dark:bg-green-800 text-black dark:text-white
                     font-semibold text-base border-2 border-[#009900] rounded-full transition-colors disabled:bg-[#88cc88]
                     disabled:cursor-not-allowed"
                    >
                        {loading ? 'Connexion...' : 'Connexion'}
                    </button>
                    <button onClick={() => setIsSuperviseur(!isSuperviseur)} className="px-10 py-3 hover:bg-cyan-100
                 dark:bg-green-800 text-black dark:text-white font-semibold text-base rounded-2xl transition-colors disabled:bg-[#88cc88] disabled:cursor-not-allowed"
                    >Clicker pour se connecter en tant que Superviseur</button>
                </div>
            </form>
        </div>
    )
}