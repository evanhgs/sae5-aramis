'use client';

import {useAuth} from "@/lib/auth";
import {useRouter} from "next/navigation";
import {useEffect} from "react";

export const PreparateurRoutes = ({children}: {children: React.ReactNode}) => {
    const {user, loading} = useAuth();
    const nav = useRouter();

    useEffect(() => {
        if (loading) return;

        if (!user) {
            nav.replace('/login?role=preparateur');
            return;
        }

        // Only allow PREPARATEUR role
        if (user.roleUtilisateur !== 'PREPARATEUR') {
            nav.replace('/');
        }
    }, [user, loading, nav]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Chargement...</p>
            </div>
        );
    }

    if (!user || user.roleUtilisateur !== 'PREPARATEUR') {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Redirection...</p>
            </div>
        );
    }

    return <>{children}</>;
}