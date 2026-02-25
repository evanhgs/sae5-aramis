'use client';
import { User } from "@/types/user";
import axios from "axios";
import { createContext, useContext, useState, useEffect } from "react";

interface AuthContextType {
    user: User | undefined;
    loginSuperviseur: (login: string, password: string) => Promise<void>;
    loginPreparateur: (codePreparateur: string) => Promise<void>;
    logout: () => void;
    loading: boolean;
}

interface AuthProviderProps {
    children: React.ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth doit être utilisé dans AuthProvider");
    }
    return context;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {

    const [user, setUser] = useState<User | undefined>(undefined);
    const [loading, setLoading] = useState(true);

    // charge user si token existe
    useEffect(() => {
        const token = localStorage.getItem("token");

        if (token) {
            axios.get("/api/me", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })
                .then(res => setUser(res.data))
                .catch(() => {
                    localStorage.removeItem("token");
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);


    // login et set l'auth dans l'app
    const loginSuperviseur = async (codePreparateur: string, password: string) => {
        const response = await axios.post('/api/login/superviseur', { codePreparateur, password })
        const { token } = response.data
        localStorage.setItem('token', token)
        
        // On récupère l'utilisateur complet après avoir stocké le token
        const meRes = await axios.get("/api/me", {
            headers: { Authorization: `Bearer ${token}` }
        })
        setUser(meRes.data);
    }

    const loginPreparateur = async (codePreparateur: string) => {
        const response = await axios.post('/api/login/preparateur', { codePreparateur })
        const {token} = response.data
        localStorage.setItem('token', token)
        
        // On récupère l'utilisateur complet après avoir stocké le token
        const meRes = await axios.get("/api/me", {
            headers: { Authorization: `Bearer ${token}` }
        })
        setUser(meRes.data);
    }

    const logout = () => {
        localStorage.removeItem('token')
        setUser(undefined);
        window.location.href = '/';
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                loginSuperviseur,
                loginPreparateur,
                logout,
                loading
            }}
        >
            {children}
        </AuthContext.Provider>

    )
}

