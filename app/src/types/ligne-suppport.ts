export type LigneSupportDTO = {
  id: number;
  codeSupport: number;
  codeProduit: string;
  designation: string;
  quantitePrevue: number;
  quantitePreparee: number;
  quantiteManquante: number | null;
  hauteurCm: string; // decimal comes as string from PostgreSQL
  longueurCm: string;
  largeurCm: string;
  statut: "A_PRELEVER" | "EN_COURS" | "TERMINE" | "MANQUANT";
  typeContenant: "PALETTE" | "COMBI";
  position: {
    zone: string;
    allee: number;
    emplacement: number;
    niveau: string;
  };
};
