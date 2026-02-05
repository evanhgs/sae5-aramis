import bcrypt from "bcrypt";
import {db} from "@/lib/db";
import {utilisateur} from "@/db/schema";
import {sql} from "drizzle-orm";
import jwt from "jsonwebtoken";

export function generatePassword(T: string) {
    return bcrypt.hashSync(T, 10);
}

export async function createCodePreparateur(): Promise<string> {
    const lastUser = await db
        .select({codePreparateur: utilisateur.codePreparateur})
        .from(utilisateur)
        .orderBy(sql`${utilisateur.codePreparateur} DESC`)
        .limit(1);

    if (lastUser.length === 0 || !lastUser[0].codePreparateur) {
        return '001';
    }
    const lastCode = parseInt(lastUser[0].codePreparateur);
    const newCode = lastCode + 1;

    return newCode.toString().padStart(3, '0');
}

export function decodeToken(token: string) {
    try {
        jwt.verify(token, process.env.JWT_SECRET!);
        const base64Payload = token.split(".")[1];
        const payload = Buffer.from(base64Payload, "base64").toString();
        return JSON.parse(payload);
    } catch {
        return null;
    }
}