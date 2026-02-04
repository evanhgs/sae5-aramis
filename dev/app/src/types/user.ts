export interface User {
    id: number;
    codePreparateur?: string | null;
    roleUtilisateur: EnumRoleUtilisateur;
    nom: string;
    prenom: string;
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
