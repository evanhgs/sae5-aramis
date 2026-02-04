import { useAuth } from "@/lib/auth";
import { AxiosError } from "axios";
import React from "react";

type LoginFormProps = {
    onSuccess: () => void;
};

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
    const [loginValue, setLoginValue] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [errors, setErrors] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    const { login } = useAuth();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors('');

        try {
            await login(loginValue, password);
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

    return (
        <form onSubmit={handleLogin}>
            {errors && <div className="error">{errors}</div>}
            <input
                type="text"
                placeholder="login"
                value={loginValue}
                onChange={(e) => setLoginValue(e.target.value)}
            />
            <input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit" disabled={loading}>
                {loading ? 'Connexion...' : 'Se connecter'}
            </button>
        </form>
    )
}