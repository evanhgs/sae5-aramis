'use client';

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export const AutoRedirect = ({ children }: { children: React.ReactNode }) => {
    const { user, loading } = useAuth();
    const router = useRouter();
    const hasRedirected = useRef(false);

    useEffect(() => {
        if (loading) return;

        if (!user) {
            // No user, show the role selection page
            return;
        }

        // Only redirect authenticated users once
        if (hasRedirected.current) return;
        hasRedirected.current = true;

        // Rediriger selon le rôle
        if (user.roleUtilisateur === 'PREPARATEUR') {
            router.replace('/preparateur');
        } else if (user.roleUtilisateur === 'SUPERVISEUR') {
            router.replace('/superviseur');
        } else if (user.roleUtilisateur === 'ADMIN') {
            router.replace('/superviseur/users');
        }
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Chargement...</p>
            </div>
        );
    }

    // If user exists and we're trying to show children (role selection page),
    // show redirecting message
    if (user && !hasRedirected.current) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Redirection...</p>
            </div>
        );
    }

    return <>{children}</>;
};