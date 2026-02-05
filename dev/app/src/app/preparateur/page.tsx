'use client';
import {useAuth} from "@/lib/auth";

const pagePreparateur = () => {
    const {user} = useAuth();
    return <p>salut préparateur {user?.codePreparateur}</p>
}

export default pagePreparateur;