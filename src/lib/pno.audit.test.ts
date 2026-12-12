/**
 * Contre-vérification indépendante (audit du 12/12/2026) : cas calculés à la
 * main sur la grille indicative, cas limites et mentions réglementaires.
 */
import { describe, expect, it } from "vitest";
import { grilleMarcheIndicative } from "../data/pno/grille-marche-indicative";
import { COURTIER } from "./courtier";
import { ProfilInvalideError, estimerEconomie, estimerPrimeMarche, lireGrille, type ProfilBien } from "./pno";

const grille = lireGrille(grilleMarcheIndicative);
const SOCLE = ["incendie", "degatsDesEaux", "responsabiliteCivile", "catastrophesNaturelles"] as const;
const p = (x: Partial<ProfilBien>): ProfilBien => ({
  type: "appartement", zone: "moyenne", meuble: false, vacant: false, primeActuelle: 200, garanties: [...SOCLE], ...x,
});

describe("audit — primes et économies à la main", () => {
  it("T2 de 45 m², ville moyenne, nu, socle : 75–145 € ; prime de 200 € → économie 55 à 125 €", () => {
    const r = estimerEconomie(grille, p({ surfaceM2: 45 }));
    expect(r.primeMarche).toEqual({ basse: 75, haute: 145 });
    expect(r.economie).toEqual({ basse: 55, haute: 125 });
  });

  it("studio de 25 m² à Paris, meublé : 55 × 1,2 × 1,1 = 72,6 → 75 € ; 110 × 1,32 = 145,2 → 145 €", () => {
    const r = estimerPrimeMarche(grille, p({ surfaceM2: 25, zone: "paris", meuble: true }));
    expect(r.prime).toEqual({ basse: 75, haute: 145 });
  });

  it("maison de 200 m², zone à risque, vacante, vol + perte de loyers : 370 à 755 €", () => {
    // 250 × 1,3 × 1,05 + 10 + 20 = 371,25 → 370 ; 480 × 1,3 × 1,05 + 40 + 60 = 755,2 → 755.
    const r = estimerPrimeMarche(grille, p({ type: "maison", surfaceM2: 200, zone: "risque", vacant: true, garanties: [...SOCLE, "volVandalisme", "perteDeLoyers"] }));
    expect(r.prime).toEqual({ basse: 370, haute: 755 });
    expect(r.optionsComptees).toEqual(["volVandalisme", "perteDeLoyers"]);
  });

  it("immeuble de 6 lots sans surface : tranche 4-8 lots, 540 à 980 €", () => {
    expect(estimerPrimeMarche(grille, p({ type: "immeuble", pieces: 6 })).prime).toEqual({ basse: 540, haute: 980 });
  });

  it("cas limites : 30 m² pile reste dans la 1re tranche, 30,5 m² passe à la 2e ; la surface prime sur les pièces", () => {
    expect(estimerPrimeMarche(grille, p({ surfaceM2: 30 })).tranche.primeBasse).toBe(55);
    expect(estimerPrimeMarche(grille, p({ surfaceM2: 30.5 })).tranche.primeBasse).toBe(75);
    expect(estimerPrimeMarche(grille, p({ surfaceM2: 25, pieces: 5 })).tranche.primeBasse).toBe(55);
  });

  it("cas limites : prime déjà sous la fourchette → économie nulle ; ni surface ni pièces → erreur", () => {
    const r = estimerEconomie(grille, p({ surfaceM2: 45, primeActuelle: 60 }));
    expect(r.economie).toEqual({ basse: 0, haute: 0 });
    expect(r.primeDejaBasse).toBe(true);
    expect(() => estimerEconomie(grille, p({}))).toThrow(ProfilInvalideError);
  });
});

describe("audit — mentions d’intermédiaire en assurance", () => {
  it("ORIAS, médiateur de la consommation (C. conso. L616-1) et adresse renseignés", () => {
    expect(COURTIER.orias).toBe("23003562");
    expect(COURTIER.mediateur.trim()).not.toBe("");
    expect(COURTIER.adresse.trim()).not.toBe("");
  });

  it("la grille d’exemple reste une fourchette indicative, jamais présentée comme un tarif", () => {
    expect(grille.nature).toBe("fourchette-marche-indicative");
    expect(grille.libelle.toLowerCase()).toContain("indicative");
  });
});
