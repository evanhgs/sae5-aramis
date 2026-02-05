'use client';

import {useAuth} from "@/lib/auth";
import {useRouter} from "next/navigation";
import {useEffect} from "react";

export const PreparateurRoutes = ({children}: {children: React.ReactNode}) => {
    const {user} = useAuth();
    const nav = useRouter();

    useEffect(() => {
        if (!user) nav.replace('/login');
        const token = localStorage.getItem("token");

        if (!token || !user || (user.roleUtilisateur !== 'PREPARATEUR' && user.roleUtilisateur !== 'SUPERVISEUR')) {
            nav.replace('/');
        }
    }, [user, nav])

    return <>{children}</>;
}