import bcrypt from "bcrypt";

export function createLogin(nom: string, prenom: string) {
    return nom.toLowerCase().slice(0, 7) + prenom.toLowerCase().slice(0, 1);
}

export function createRandomPassword(login: string) {
    return bcrypt.hashSync(login, 10);
}

export function decodeToken(token: string) {
    try {
        const base64Payload = token.split(".")[1];
        const payload = Buffer.from(base64Payload, "base64").toString();
        return JSON.parse(payload);
    } catch {
        return null;
    }
}