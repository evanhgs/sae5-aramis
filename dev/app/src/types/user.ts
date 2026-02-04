export interface User {
    codeUtilisateur: number; // id du user
    roleUtilisateur: EnumRoleUtilisateur;
    nom: string;
    prenom: string;
    codePreparateur?: string | null;
    actif: boolean;
    dateCreation: Date;
}

export interface CreateUserRequest {
    codePreparateur: string | null;
    roleUtilisateur: EnumRoleUtilisateur;
    nom: string;
    prenom: string;
}

export type EnumRoleUtilisateur = 'PREPARATEUR' | 'SUPERVISEUR' | 'ADMIN';
