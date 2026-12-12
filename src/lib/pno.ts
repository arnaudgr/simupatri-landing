/**
 * Moteur du simulateur « Assurance propriétaire non occupant (PNO) ».
 *
 * Fonctions pures uniquement : aucune lecture réseau, aucun état global.
 * La grille de primes est une donnée séparée (voir src/data/pno/) que l'on
 * valide avec `lireGrille` avant de l'utiliser avec `estimerEconomie`.
 *
 * Format de grille (une grille partenaire devra respecter exactement ce format) :
 *
 *   {
 *     id, libelle, nature: "fourchette-marche-indicative" | "grille-partenaire",
 *     dateReference: "AAAA-MM", devise: "EUR",
 *     sources: [{ titre, url, consulte }],
 *     biens: {
 *       appartement | maison | immeuble: {
 *         unitePieces: "pieces" | "lots",
 *         tranches: [ { surfaceMaxM2, piecesMax, primeBasse, primeHaute }, ... ]
 *         // triées par ordre croissant ; la dernière a surfaceMaxM2 = piecesMax = null
 *       }
 *     },
 *     zones: { <code>: { libelle, coefficient } },
 *     coefficients: { meuble, vacant },
 *     garanties: {
 *       <code>: { libelle, socle: true }                         // incluse dans la prime de base
 *             | { libelle, socle: false, supplementBas, supplementHaut } // option payante
 *     }
 *   }
 *
 * Prime estimée = (prime de base de la tranche × coefficient de zone
 *                  × coefficient meublé × coefficient vacant)
 *                 + suppléments des options détenues aujourd'hui.
 * Le calcul est fait séparément pour la borne basse et la borne haute.
 */

export const TYPES_BIEN = ["appartement", "maison", "immeuble"] as const;
export type TypeBien = (typeof TYPES_BIEN)[number];

export const GARANTIES = [
  "incendie",
  "degatsDesEaux",
  "responsabiliteCivile",
  "catastrophesNaturelles",
  "volVandalisme",
  "perteDeLoyers",
  "brisDeGlace",
] as const;
export type CodeGarantie = (typeof GARANTIES)[number];

export const NATURES_GRILLE = ["fourchette-marche-indicative", "grille-partenaire"] as const;
export type NatureGrille = (typeof NATURES_GRILLE)[number];

export interface SourceGrille {
  titre: string;
  url: string;
  consulte: string;
}

export interface Tranche {
  /** Surface maximale incluse (m²). `null` pour la dernière tranche (au-delà). */
  surfaceMaxM2: number | null;
  /** Nombre de pièces (ou de lots pour un immeuble) maximal inclus. `null` pour la dernière tranche. */
  piecesMax: number | null;
  /** Prime annuelle TTC, garanties socle, zone de référence, bien nu loué. */
  primeBasse: number;
  primeHaute: number;
}

export interface GrilleBien {
  unitePieces: "pieces" | "lots";
  tranches: Tranche[];
}

export interface Zone {
  libelle: string;
  coefficient: number;
}

export type Garantie =
  | { libelle: string; socle: true }
  | { libelle: string; socle: false; supplementBas: number; supplementHaut: number };

export interface Grille {
  id: string;
  libelle: string;
  nature: NatureGrille;
  dateReference: string;
  devise: "EUR";
  sources: SourceGrille[];
  biens: Record<TypeBien, GrilleBien>;
  zones: Record<string, Zone>;
  coefficients: { meuble: number; vacant: number };
  garanties: Record<CodeGarantie, Garantie>;
}

export class GrilleInvalideError extends Error {
  readonly erreurs: string[];
  constructor(erreurs: string[]) {
    super(`Grille PNO invalide : ${erreurs.join(" ; ")}`);
    this.name = "GrilleInvalideError";
    this.erreurs = erreurs;
  }
}

/* ------------------------------------------------------------------ */
/* Lecture et validation de la grille                                  */
/* ------------------------------------------------------------------ */

function estObjet(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function estMontant(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function estMaxTranche(v: unknown): v is number | null {
  return v === null || (typeof v === "number" && Number.isFinite(v) && v > 0);
}

/**
 * Valide une grille inconnue (JSON, import TS, réponse d'API…) et la renvoie typée.
 * Lève `GrilleInvalideError` avec la liste complète des problèmes détectés.
 */
export function lireGrille(brut: unknown): Grille {
  const e: string[] = [];
  if (!estObjet(brut)) throw new GrilleInvalideError(["la grille doit être un objet"]);

  for (const champ of ["id", "libelle", "dateReference"] as const) {
    if (typeof brut[champ] !== "string" || (brut[champ] as string).trim() === "") {
      e.push(`champ « ${champ} » manquant`);
    }
  }
  if (!NATURES_GRILLE.includes(brut.nature as NatureGrille)) {
    e.push(`« nature » doit valoir ${NATURES_GRILLE.join(" ou ")}`);
  }
  if (brut.devise !== "EUR") e.push("« devise » doit valoir EUR");
  if (
    brut.nature === "fourchette-marche-indicative" &&
    typeof brut.libelle === "string" &&
    !brut.libelle.toLowerCase().includes("indicative")
  ) {
    e.push("une grille de marché doit être libellée « fourchette de marché indicative »");
  }

  if (!Array.isArray(brut.sources) || brut.sources.length === 0) {
    e.push("au moins une source est requise");
  } else {
    brut.sources.forEach((s, i) => {
      if (!estObjet(s) || typeof s.titre !== "string" || typeof s.url !== "string" || typeof s.consulte !== "string") {
        e.push(`source n°${i + 1} incomplète (titre, url, consulte)`);
      }
    });
  }

  // Biens et tranches
  if (!estObjet(brut.biens)) {
    e.push("« biens » manquant");
  } else {
    for (const type of TYPES_BIEN) {
      const bien = brut.biens[type];
      if (!estObjet(bien)) {
        e.push(`bien « ${type} » manquant`);
        continue;
      }
      if (bien.unitePieces !== "pieces" && bien.unitePieces !== "lots") {
        e.push(`${type} : « unitePieces » doit valoir pieces ou lots`);
      }
      if (!Array.isArray(bien.tranches) || bien.tranches.length === 0) {
        e.push(`${type} : aucune tranche`);
        continue;
      }
      let surfacePrec = 0;
      let piecesPrec = 0;
      bien.tranches.forEach((t, i) => {
        const ref = `${type}, tranche n°${i + 1}`;
        const derniere = i === (bien.tranches as unknown[]).length - 1;
        if (!estObjet(t)) {
          e.push(`${ref} : format invalide`);
          return;
        }
        if (!estMaxTranche(t.surfaceMaxM2) || !estMaxTranche(t.piecesMax)) {
          e.push(`${ref} : surfaceMaxM2 et piecesMax doivent être des nombres positifs ou null`);
          return;
        }
        if (derniere && (t.surfaceMaxM2 !== null || t.piecesMax !== null)) {
          e.push(`${ref} : la dernière tranche doit être ouverte (surfaceMaxM2 et piecesMax à null)`);
        }
        if (!derniere && (t.surfaceMaxM2 === null || t.piecesMax === null)) {
          e.push(`${ref} : seule la dernière tranche peut être ouverte`);
        }
        if (t.surfaceMaxM2 !== null && t.surfaceMaxM2 <= surfacePrec) {
          e.push(`${ref} : les surfaces doivent être croissantes`);
        }
        if (t.piecesMax !== null && t.piecesMax <= piecesPrec) {
          e.push(`${ref} : les nombres de pièces doivent être croissants`);
        }
        surfacePrec = t.surfaceMaxM2 ?? surfacePrec;
        piecesPrec = t.piecesMax ?? piecesPrec;
        if (!estMontant(t.primeBasse) || !estMontant(t.primeHaute) || t.primeBasse <= 0) {
          e.push(`${ref} : primes basse et haute doivent être des montants positifs`);
        } else if (t.primeBasse > t.primeHaute) {
          e.push(`${ref} : prime basse supérieure à la prime haute`);
        }
      });
    }
  }

  // Zones
  if (!estObjet(brut.zones) || Object.keys(brut.zones).length === 0) {
    e.push("au moins une zone est requise");
  } else {
    for (const [code, z] of Object.entries(brut.zones)) {
      if (!estObjet(z) || typeof z.libelle !== "string" || typeof z.coefficient !== "number" || !(z.coefficient > 0)) {
        e.push(`zone « ${code} » : libellé et coefficient positif requis`);
      }
    }
  }

  // Coefficients
  if (!estObjet(brut.coefficients)) {
    e.push("« coefficients » manquant");
  } else {
    for (const c of ["meuble", "vacant"] as const) {
      const v = brut.coefficients[c];
      if (typeof v !== "number" || !(v > 0)) e.push(`coefficient « ${c} » doit être un nombre positif`);
    }
  }

  // Garanties
  if (!estObjet(brut.garanties)) {
    e.push("« garanties » manquant");
  } else {
    for (const code of GARANTIES) {
      const g = brut.garanties[code];
      if (!estObjet(g) || typeof g.libelle !== "string" || typeof g.socle !== "boolean") {
        e.push(`garantie « ${code} » manquante ou incomplète`);
        continue;
      }
      if (!g.socle) {
        if (!estMontant(g.supplementBas) || !estMontant(g.supplementHaut)) {
          e.push(`garantie « ${code} » : suppléments bas et haut requis`);
        } else if (g.supplementBas > g.supplementHaut) {
          e.push(`garantie « ${code} » : supplément bas supérieur au supplément haut`);
        }
      }
    }
  }

  if (e.length > 0) throw new GrilleInvalideError(e);
  return brut as unknown as Grille;
}

/* ------------------------------------------------------------------ */
/* Estimation                                                          */
/* ------------------------------------------------------------------ */

export interface ProfilBien {
  type: TypeBien;
  /** Critère de taille : la surface est prioritaire si elle est renseignée. */
  surfaceM2?: number;
  /** Nombre de pièces (appartement, maison) ou de lots (immeuble). */
  pieces?: number;
  zone: string;
  meuble: boolean;
  vacant: boolean;
  /** Prime annuelle actuelle TTC, en euros. */
  primeActuelle: number;
  /** Garanties présentes dans le contrat actuel. */
  garanties: CodeGarantie[];
}

export interface Fourchette {
  basse: number;
  haute: number;
}

export interface ResultatPNO {
  tranche: Tranche;
  /** Prime de marché estimée pour des garanties équivalentes. */
  primeMarche: Fourchette;
  /** Économie potentielle annuelle (jamais négative). */
  economie: Fourchette;
  /** Vrai si la prime actuelle est déjà sous la fourchette basse. */
  primeDejaBasse: boolean;
  /** Garanties socle absentes du contrat déclaré (à vérifier en priorité). */
  garantiesSocleManquantes: CodeGarantie[];
  /** Options prises en compte dans l'estimation. */
  optionsComptees: CodeGarantie[];
}

export class ProfilInvalideError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfilInvalideError";
  }
}

/** Arrondi commercial à 5 € près (évite une fausse précision). */
export function arrondir5(n: number): number {
  return Math.round(n / 5) * 5;
}

/** Trouve la tranche correspondant à la surface (prioritaire) ou au nombre de pièces/lots. */
export function trouverTranche(bien: GrilleBien, surfaceM2?: number, pieces?: number): Tranche {
  const parSurface = surfaceM2 !== undefined && surfaceM2 > 0;
  const parPieces = !parSurface && pieces !== undefined && pieces > 0;
  if (!parSurface && !parPieces) {
    throw new ProfilInvalideError("Renseignez une surface ou un nombre de pièces / lots supérieur à 0.");
  }
  for (const t of bien.tranches) {
    const max = parSurface ? t.surfaceMaxM2 : t.piecesMax;
    const valeur = parSurface ? surfaceM2! : pieces!;
    if (max === null || valeur <= max) return t;
  }
  // Inatteignable pour une grille validée (dernière tranche ouverte).
  return bien.tranches[bien.tranches.length - 1];
}

/** Prime de marché estimée pour un profil, garanties actuelles équivalentes. */
export function estimerPrimeMarche(grille: Grille, profil: Omit<ProfilBien, "primeActuelle">): {
  tranche: Tranche;
  prime: Fourchette;
  optionsComptees: CodeGarantie[];
} {
  const bien = grille.biens[profil.type];
  if (!bien) throw new ProfilInvalideError(`Type de bien inconnu : ${profil.type}`);
  const zone = grille.zones[profil.zone];
  if (!zone) throw new ProfilInvalideError(`Zone inconnue : ${profil.zone}`);

  const tranche = trouverTranche(bien, profil.surfaceM2, profil.pieces);
  const coef =
    zone.coefficient *
    (profil.meuble ? grille.coefficients.meuble : 1) *
    (profil.vacant ? grille.coefficients.vacant : 1);

  let basse = tranche.primeBasse * coef;
  let haute = tranche.primeHaute * coef;
  const optionsComptees: CodeGarantie[] = [];
  for (const code of GARANTIES) {
    const g = grille.garanties[code];
    if (!g.socle && profil.garanties.includes(code)) {
      basse += g.supplementBas;
      haute += g.supplementHaut;
      optionsComptees.push(code);
    }
  }
  return { tranche, prime: { basse: arrondir5(basse), haute: arrondir5(haute) }, optionsComptees };
}

/**
 * Fourchette d'économie potentielle annuelle.
 *  - économie basse = prime actuelle − prime de marché haute (au moins 0)
 *  - économie haute = prime actuelle − prime de marché basse (au moins 0)
 * Ce n'est jamais un montant garanti : une étude personnalisée reste nécessaire.
 */
export function estimerEconomie(grille: Grille, profil: ProfilBien): ResultatPNO {
  if (!Number.isFinite(profil.primeActuelle) || profil.primeActuelle < 0) {
    throw new ProfilInvalideError("La prime actuelle doit être un montant positif ou nul.");
  }
  const { tranche, prime, optionsComptees } = estimerPrimeMarche(grille, profil);
  const economie: Fourchette = {
    basse: Math.max(0, arrondir5(profil.primeActuelle - prime.haute)),
    haute: Math.max(0, arrondir5(profil.primeActuelle - prime.basse)),
  };
  const garantiesSocleManquantes = GARANTIES.filter(
    (code) => grille.garanties[code].socle && !profil.garanties.includes(code),
  );
  return {
    tranche,
    primeMarche: prime,
    economie,
    primeDejaBasse: profil.primeActuelle <= prime.basse,
    garantiesSocleManquantes,
    optionsComptees,
  };
}
