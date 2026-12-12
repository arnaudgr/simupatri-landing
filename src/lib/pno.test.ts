import { describe, expect, it } from "vitest";
import { grilleMarcheIndicative } from "../data/pno/grille-marche-indicative";
import {
  GrilleInvalideError,
  ProfilInvalideError,
  arrondir5,
  estimerEconomie,
  estimerPrimeMarche,
  lireGrille,
  trouverTranche,
  type ProfilBien,
} from "./pno";

/** Copie profonde modifiable de la grille d'exemple. */
function copieGrille(): Record<string, any> {
  return JSON.parse(JSON.stringify(grilleMarcheIndicative));
}

const grille = lireGrille(grilleMarcheIndicative);

const SOCLE = ["incendie", "degatsDesEaux", "responsabiliteCivile", "catastrophesNaturelles"] as const;

const profilT2: ProfilBien = {
  type: "appartement",
  surfaceM2: 45,
  zone: "moyenne",
  meuble: false,
  vacant: false,
  primeActuelle: 250,
  garanties: [...SOCLE],
};

describe("lireGrille", () => {
  it("accepte la grille d'exemple et conserve son étiquette indicative", () => {
    expect(grille.nature).toBe("fourchette-marche-indicative");
    expect(grille.libelle.toLowerCase()).toContain("indicative");
    expect(grille.sources.length).toBeGreaterThan(0);
    expect(grille.biens.immeuble.unitePieces).toBe("lots");
  });

  it("rejette une valeur qui n'est pas un objet", () => {
    expect(() => lireGrille(null)).toThrow(GrilleInvalideError);
    expect(() => lireGrille([1, 2])).toThrow(GrilleInvalideError);
  });

  it("rejette une grille mal formée en listant toutes les erreurs", () => {
    const g = copieGrille();
    g.biens.maison.tranches[0].primeBasse = 500; // > primeHaute
    g.biens.appartement.tranches[1].surfaceMaxM2 = 10; // non croissant
    g.biens.immeuble.tranches.at(-1).surfaceMaxM2 = 900; // dernière tranche fermée
    delete g.garanties.perteDeLoyers;
    g.zones.paris.coefficient = 0;
    g.devise = "USD";
    try {
      lireGrille(g);
      expect.unreachable("la grille aurait dû être rejetée");
    } catch (err) {
      expect(err).toBeInstanceOf(GrilleInvalideError);
      const erreurs = (err as GrilleInvalideError).erreurs.join("\n");
      expect(erreurs).toMatch(/maison, tranche n°1 : prime basse supérieure/);
      expect(erreurs).toMatch(/appartement, tranche n°2 : les surfaces doivent être croissantes/);
      expect(erreurs).toMatch(/immeuble, tranche n°3 : la dernière tranche doit être ouverte/);
      expect(erreurs).toMatch(/garantie « perteDeLoyers » manquante/);
      expect(erreurs).toMatch(/zone « paris »/);
      expect(erreurs).toMatch(/devise/);
    }
  });

  it("rejette une grille de marché qui ne se dit pas indicative", () => {
    const g = copieGrille();
    g.libelle = "Tarifs garantis";
    expect(() => lireGrille(g)).toThrow(/fourchette de marché indicative/);
  });

  it("rejette une grille sans source ou avec un type de bien manquant", () => {
    const g = copieGrille();
    g.sources = [];
    delete g.biens.immeuble;
    expect(() => lireGrille(g)).toThrow(/source[\s\S]*immeuble/);
  });

  it("accepte une grille partenaire au même format", () => {
    const g = copieGrille();
    g.nature = "grille-partenaire";
    g.libelle = "Assureur X — grille 2027";
    expect(lireGrille(g).nature).toBe("grille-partenaire");
  });
});

describe("trouverTranche", () => {
  it("utilise la surface en priorité, bornes incluses", () => {
    expect(trouverTranche(grille.biens.appartement, 30).surfaceMaxM2).toBe(30);
    expect(trouverTranche(grille.biens.appartement, 31).surfaceMaxM2).toBe(50);
    expect(trouverTranche(grille.biens.appartement, 400).surfaceMaxM2).toBeNull();
  });

  it("utilise le nombre de pièces (ou de lots) si la surface est absente", () => {
    expect(trouverTranche(grille.biens.maison, undefined, 4).piecesMax).toBe(5);
    expect(trouverTranche(grille.biens.immeuble, undefined, 12).piecesMax).toBeNull();
  });

  it("exige une surface ou un nombre de pièces", () => {
    expect(() => trouverTranche(grille.biens.maison)).toThrow(ProfilInvalideError);
    expect(() => trouverTranche(grille.biens.maison, 0, 0)).toThrow(ProfilInvalideError);
  });
});

describe("estimerPrimeMarche", () => {
  it("applique zone, meublé et options détenues", () => {
    const base = estimerPrimeMarche(grille, profilT2).prime;
    expect(base).toEqual({ basse: 75, haute: 145 });

    const r = estimerPrimeMarche(grille, {
      ...profilT2,
      zone: "paris",
      meuble: true,
      garanties: [...SOCLE, "perteDeLoyers"],
    });
    // 75 × 1,2 × 1,1 + 20 = 119 → 120 ; 145 × 1,2 × 1,1 + 60 = 251,4 → 250
    expect(r.prime).toEqual({ basse: 120, haute: 250 });
    expect(r.optionsComptees).toEqual(["perteDeLoyers"]);
  });

  it("rejette une zone inconnue", () => {
    expect(() => estimerPrimeMarche(grille, { ...profilT2, zone: "lune" })).toThrow(/Zone inconnue/);
  });
});

describe("estimerEconomie", () => {
  it("renvoie une fourchette basse / haute cohérente", () => {
    const r = estimerEconomie(grille, profilT2);
    // marché 75-145 €, prime actuelle 250 € → économie 105 à 175 €
    expect(r.economie).toEqual({ basse: 105, haute: 175 });
    expect(r.economie.basse).toBeLessThanOrEqual(r.economie.haute);
    expect(r.primeDejaBasse).toBe(false);
  });

  it("borne basse à 0 si la prime actuelle est dans la fourchette de marché", () => {
    const r = estimerEconomie(grille, { ...profilT2, primeActuelle: 110 });
    expect(r.economie).toEqual({ basse: 0, haute: 35 });
    expect(r.primeDejaBasse).toBe(false);
  });

  it("économie nulle si la prime actuelle est déjà basse", () => {
    const r = estimerEconomie(grille, { ...profilT2, primeActuelle: 60 });
    expect(r.economie).toEqual({ basse: 0, haute: 0 });
    expect(r.primeDejaBasse).toBe(true);
  });

  it("signale les garanties socle absentes du contrat déclaré", () => {
    const r = estimerEconomie(grille, { ...profilT2, garanties: ["incendie", "responsabiliteCivile"] });
    expect(r.garantiesSocleManquantes).toEqual(["degatsDesEaux", "catastrophesNaturelles"]);
  });

  it("rejette une prime actuelle négative ou non numérique", () => {
    expect(() => estimerEconomie(grille, { ...profilT2, primeActuelle: -1 })).toThrow(ProfilInvalideError);
    expect(() => estimerEconomie(grille, { ...profilT2, primeActuelle: Number.NaN })).toThrow(ProfilInvalideError);
  });
});

describe("arrondir5", () => {
  it("arrondit à 5 € près", () => {
    expect(arrondir5(102)).toBe(100);
    expect(arrondir5(103)).toBe(105);
  });
});
