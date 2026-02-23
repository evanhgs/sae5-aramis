'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { LoginForm } from "@/features/auth/login-form";
import {useAuth} from "@/lib/auth";
import {useEffect} from "react";

const LoginPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const {user, loading} = useAuth();
    const role = searchParams.get('role') || 'preparateur';

    useEffect(() => {
        if (loading) return;

        if (user) {
            if (user.roleUtilisateur === 'PREPARATEUR') {
                router.replace('/preparateur');
            } else if (user.roleUtilisateur === 'SUPERVISEUR') {
                router.replace('/superviseur');
            } else if (user.roleUtilisateur === 'ADMIN') {
                router.replace('/superviseur/users');
            }
        }
    }, [user, loading, router]);

    if (loading || user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Redirection...</p>
            </div>
        );
    }

    return (
        <LoginForm
            role={role}
            onSuccess={() => {
                // Let the auth state update naturally trigger the redirect
                // No need for window.location.reload()
            }}
        />
    )
}

export default LoginPage;