export interface User {
    code_utilisateur: number;
    code_role: number;
    nom: string;
    prenom: string;
    code_preparateur?: string;
    actif: boolean;
    date_creation: Date;
}

export interface Client {
    code_client: number;
    adresse: string;
    actif: boolean;
} 