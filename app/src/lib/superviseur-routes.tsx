'use client';

import {useAuth} from "@/lib/auth";
import {useRouter} from "next/navigation";
import {useEffect} from "react";

export const SuperviseurRoutes = ({children}: {children: React.ReactNode}) => {
    const {user, loading} = useAuth();
    const nav = useRouter();

    useEffect(() => {
        if (loading) return;

        if (!user) {
            nav.replace('/login?role=superviseur');
            return;
        }

        // Only allow SUPERVISEUR or ADMIN roles
        if (user.roleUtilisateur !== 'SUPERVISEUR' && user.roleUtilisateur !== 'ADMIN') {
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

    if (!user || (user.roleUtilisateur !== 'SUPERVISEUR' && user.roleUtilisateur !== 'ADMIN')) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Redirection...</p>
            </div>
        );
    }

    return <>{children}</>;
}