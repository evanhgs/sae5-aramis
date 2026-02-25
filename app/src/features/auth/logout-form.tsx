'use client'
import {useAuth} from "@/lib/auth";
import {useEffect} from "react";

export default function LogoutForm() {
    const { logout } = useAuth();

    useEffect(() => {
        logout();
    }, [logout]);

    return (
        <div className="flex items-center justify-center min-h-screen">
            <p className="text-lg">Déconnexion en cours...</p>
        </div>
    );
}