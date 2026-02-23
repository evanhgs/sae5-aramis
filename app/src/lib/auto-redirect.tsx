'use client';

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export const AutoRedirect = ({ children }: { children: React.ReactNode }) => {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (loading) return; // Attendre le chargement

        if (user) {
            // Rediriger selon le rôle
            if (user.roleUtilisateur === 'PREPARATEUR') {
                router.replace('/preparateur');
            } else if (user.roleUtilisateur === 'SUPERVISEUR') {
                router.replace('/superviseur');
            } else if (user.roleUtilisateur === 'ADMIN') {
                router.replace('/superviseur/users');
            }
        }
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Chargement...</p>
            </div>
        );
    }

    return <>{children}</>;
};