export interface SupportRequest {
    codeSupport: number;
    numeroSupport: string;
    codeCommande: number;
    codePreparateur?: number | null;
    typeContenant?: "PALETTE" | "COMBI";
    statut: "EN_ATTENTE" | "EN_COURS" | "TERMINE" | "EXPEDIE";
    ordreCircuit?: number | null;
    dateCreation: Date;
    dateDebutPreparation?: Date | null;
    dateFinPreparation?: Date | null;
}