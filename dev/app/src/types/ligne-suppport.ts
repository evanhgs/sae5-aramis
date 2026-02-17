export type LigneSupportDTO = {
    id: number;
    codeProduit: string;
    designation: string;
    quantitePrevue: number;
    statut: "A_PRELEVER" | "TERMINE" | "MANQUANT";
    position: {
        zone: string;
        allee: string;
        emplacement: string;
        niveau: string;
    };
};