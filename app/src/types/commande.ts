export interface Commande {
    codeCommande: number;
    numeroCommande: string;
    codeClient: string;
    codeQuai?: number;
    codePreparateur?: number;
    statut: "EN_ATTENTE" | "EN_COURS" | "TERMINE" | "EXPEDIE";
    dateCreation: Date;
    datePreparation?: Date;
    dateExpedition?: Date;
    commentaire?: string;
}