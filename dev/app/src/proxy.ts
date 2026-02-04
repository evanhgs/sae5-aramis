import { NextResponse, NextRequest } from 'next/server'
import { decodeToken } from './lib/utils';
import { EnumRoleUtilisateur } from './types/user';

export function proxy(request: NextRequest) {

    const { pathname } = request.nextUrl;

    const token = request.cookies.get("token")?.value;

    const isAuthPage = pathname.startsWith("/login");

    const isProtectedPage =
        request.nextUrl.pathname.startsWith("/preparateur") ||
        request.nextUrl.pathname.startsWith("/superviseur") ||
        request.nextUrl.pathname.startsWith("/admin");

    if (!token) {
        if (isProtectedPage) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        return NextResponse.next();
    }

    const decoded = decodeToken(token);

    if (!decoded) {
        const response = NextResponse.redirect(new URL('/login', request.url));
        response.cookies.delete('token');
        return response;
    }

    const userRole = decoded.roleUtilisateur as EnumRoleUtilisateur;

    if (isAuthPage) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (pathname.startsWith("/preparateur") && userRole !== "PREPARATEUR") {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (pathname.startsWith("/superviseur") && userRole !== "SUPERVISEUR") {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (pathname.startsWith("/admin") && userRole !== "ADMIN") {
        return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/login",
        "/preparateur/:path*",
        "/superviseur/:path*",
        "/admin/:path*"
    ]
};