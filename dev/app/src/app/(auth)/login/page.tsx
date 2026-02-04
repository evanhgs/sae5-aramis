'use client';
import { useRouter } from 'next/navigation';
import { LoginForm } from "@/features/auth/login-form";

const LoginPage = () => {
    const router = useRouter();

    return (
        <LoginForm
            onSuccess={() => router.replace('/')}
        />
    )
}

export default LoginPage;