'use client';
import { useRouter } from 'next/navigation';
import { LoginForm } from "@/features/auth/login-form";
import {useAuth} from "@/lib/auth";
import {useEffect} from "react";
import {getRedirectPathForRole} from "@/lib/utils";

const LoginPage = () => {
    const router = useRouter();
    const {user, loading} = useAuth();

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
            onSuccess={() => window.location.reload()}
        />
    )
}

export default LoginPage;