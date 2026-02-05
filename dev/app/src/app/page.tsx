'use client';
import {AutoRedirect} from "@/lib/auto-redirect";
import {LoginForm} from "@/features/auth/login-form";
import {User} from "@/types/user";
import {useRouter} from "next/navigation";
import LoginPage from "@/app/(auth)/login/page";

export default function Home() {
    const router = useRouter();
  return (
    <AutoRedirect>
        <div>
            <p>Bienvenue sur aramis, veuillez vous connecter si ce n'est pas le cas</p>
            <LoginPage/>
        </div>
    </AutoRedirect>
  );
}
