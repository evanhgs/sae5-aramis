import axios, {AxiosError} from "axios";
import React from "react";

type LoginFormProps = {
    onSuccess: () => void;
};

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
    const [login, setLogin] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [errors, setErrors] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors('');

        try {
            setLoading(true);
            const response = await axios.post('/api/login', {login, password});
            const {token} = response.data;
            localStorage.setItem('token', token);
            onSuccess();
        } catch (error) {
            console.error(error);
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
                name="login"
                placeholder="login"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
            />
            <input
                type="password"
                name="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <button
                type="submit"
                disabled={loading}
            >
                {loading ? 'Connexion...' : 'Se connecter'}
            </button>
        </form>
    )
}