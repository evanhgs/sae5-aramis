export type loginRequest = {
    codePreparateur: string,
    password: string
}

export interface DecodedUser {
    userId: number;
    roleUtilisateur: string;
    nom: string;
    prenom: string;
    iat?: number;
    exp?: number;
}