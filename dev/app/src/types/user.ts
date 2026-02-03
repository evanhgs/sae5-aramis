export interface User {
    code_utilisateur: number;
    code_role: number;
    nom: string;
    prenom: string;
    code_preparateur?: string | null;
    actif: boolean;
    date_creation: Date;
}

export interface CreateUserRequest {
    codePreparateur: string | null;
    codeRole: number;
    nom: string;
    prenom: string;
}