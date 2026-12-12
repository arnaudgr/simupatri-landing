/**
 * Grille d'EXEMPLE — « fourchette de marché indicative » (assurance PNO).
 *
 * ⚠ Ce ne sont PAS des tarifs partenaires. Grandval Conseil n'a pas encore de
 * grilles assureurs : ces fourchettes sont reconstruites à partir de données
 * publiques (comparateurs et articles 2026), pour donner un ordre de grandeur.
 * Pour brancher une grille partenaire : copier ce fichier, passer `nature` à
 * "grille-partenaire", remplacer les montants, puis l'importer dans
 * src/app/assurance-pno/page.tsx. Le moteur (src/lib/pno.ts) la validera.
 *
 * Unités : primes annuelles TTC en euros, garanties « socle » (incendie,
 * dégâts des eaux, responsabilité civile, catastrophes naturelles), zone de
 * référence « ville moyenne », bien loué nu, franchise standard.
 *
 * Sources publiques utilisées (consultées le 12/12/2026) :
 *  - Qivio, « Prix d'une assurance PNO en 2026 » (tarifs d'entrée mai 2026) :
 *    studio < 30 m² 65 €, T2/T3 30-80 m² 90 €, appartement > 80 m² 135 €,
 *    maison < 100 m² 160 €, maison > 100 m² 215 € ; couverture complète
 *    120-250 €/an (appartement) et 200-400 €+ (maison) ; Paris/Lyon +15 à 20 %
 *    → bornes basses des tranches et coefficient « grande métropole / Paris ».
 *    https://www.qivio.fr/habitation/assurance-pno/prix
 *  - Qivio, « Assurance PNO d'un immeuble en 2026 » : 1-3 lots < 200 m²
 *    300-540 €/an, 4-8 lots 200-500 m² 540-960 €/an, 9 lots et + 960-1 440 €/an
 *    → tranches « immeuble ».  https://www.qivio.fr/habitation/assurance-pno/immeuble
 *  - Qivio, « Assurance PNO location meublée » (avril 2026) : T2 meublé
 *    80-110 €/an, T3 100-130 €/an, maison meublée 130-200 €/an, selon le
 *    capital mobilier → coefficient meublé.  https://qivio.fr/habitation/assurance-pno/meuble
 *  - Selectra, « Prix d'une assurance PNO » : moyenne appartement 50 m²
 *    ≈ 11,78 €/mois (≈ 141 €/an), maison 90 m² ≈ 21,96 €/mois (≈ 264 €/an)
 *    → points de contrôle du milieu des fourchettes.
 *    https://selectra.info/assurance/assurance-habitation/proprietaire-non-occupant/prix
 *  - Meilleurtaux, « Assurance PNO : guide complet 2026 » : moyennes observées
 *    mai-oct. 2025 : appartement 122,59 €/an, maison 242,42 €/an ; offres
 *    d'appel dès 45-53 €/an → plancher des bornes basses.
 *    https://www.meilleurtaux.com/assurance/assurance-pno.html
 *  - Coover, « Assurance propriétaire non occupant » : moyenne nationale
 *    ≈ 158 € TTC/an, fourchette 70-200 € pour un même bien.
 *    https://www.coover.fr/assurance-proprietaire-non-occupant
 *
 * Les suppléments d'options (vol/vandalisme, bris de glace, perte de loyers)
 * et le coefficient « bien vacant » ne sont pas chiffrés précisément par ces
 * sources : ce sont des HYPOTHÈSES prudentes du cabinet, à remplacer dès que
 * des grilles partenaires seront disponibles.
 */
export const grilleMarcheIndicative = {
  id: "marche-indicatif-2026-12",
  libelle: "Fourchette de marché indicative (sources publiques, décembre 2026)",
  nature: "fourchette-marche-indicative",
  dateReference: "2026-12",
  devise: "EUR",
  sources: [
    {
      titre: "Qivio — Prix d'une assurance PNO en 2026",
      url: "https://www.qivio.fr/habitation/assurance-pno/prix",
      consulte: "2026-12-12",
    },
    {
      titre: "Qivio — Assurance PNO d'un immeuble en 2026",
      url: "https://www.qivio.fr/habitation/assurance-pno/immeuble",
      consulte: "2026-12-12",
    },
    {
      titre: "Qivio — Assurance PNO en location meublée",
      url: "https://qivio.fr/habitation/assurance-pno/meuble",
      consulte: "2026-12-12",
    },
    {
      titre: "Selectra — Prix d'une assurance PNO",
      url: "https://selectra.info/assurance/assurance-habitation/proprietaire-non-occupant/prix",
      consulte: "2026-12-12",
    },
    {
      titre: "Meilleurtaux — Assurance PNO : guide complet 2026",
      url: "https://www.meilleurtaux.com/assurance/assurance-pno.html",
      consulte: "2026-12-12",
    },
    {
      titre: "Coover — Assurance propriétaire non occupant : devis et tarifs",
      url: "https://www.coover.fr/assurance-proprietaire-non-occupant",
      consulte: "2026-12-12",
    },
  ],
  biens: {
    appartement: {
      unitePieces: "pieces",
      tranches: [
        { surfaceMaxM2: 30, piecesMax: 1, primeBasse: 55, primeHaute: 110 },
        { surfaceMaxM2: 50, piecesMax: 2, primeBasse: 75, primeHaute: 145 },
        { surfaceMaxM2: 80, piecesMax: 4, primeBasse: 95, primeHaute: 185 },
        { surfaceMaxM2: 120, piecesMax: 5, primeBasse: 125, primeHaute: 240 },
        { surfaceMaxM2: null, piecesMax: null, primeBasse: 155, primeHaute: 300 },
      ],
    },
    maison: {
      unitePieces: "pieces",
      tranches: [
        { surfaceMaxM2: 80, piecesMax: 3, primeBasse: 130, primeHaute: 240 },
        { surfaceMaxM2: 120, piecesMax: 5, primeBasse: 160, primeHaute: 300 },
        { surfaceMaxM2: 180, piecesMax: 7, primeBasse: 200, primeHaute: 380 },
        { surfaceMaxM2: null, piecesMax: null, primeBasse: 250, primeHaute: 480 },
      ],
    },
    immeuble: {
      unitePieces: "lots",
      tranches: [
        { surfaceMaxM2: 200, piecesMax: 3, primeBasse: 300, primeHaute: 560 },
        { surfaceMaxM2: 500, piecesMax: 8, primeBasse: 540, primeHaute: 980 },
        { surfaceMaxM2: null, piecesMax: null, primeBasse: 960, primeHaute: 1500 },
      ],
    },
  },
  zones: {
    rurale: { libelle: "Commune rurale ou petite ville", coefficient: 0.9 },
    moyenne: { libelle: "Ville moyenne (référence)", coefficient: 1 },
    metropole: { libelle: "Grande métropole (Lyon, Marseille, Nantes, Bordeaux…)", coefficient: 1.15 },
    paris: { libelle: "Paris et petite couronne", coefficient: 1.2 },
    risque: { libelle: "Zone à risque connu (inondation, argiles, littoral exposé)", coefficient: 1.3 },
  },
  coefficients: {
    meuble: 1.1, // capital mobilier à couvrir : légère majoration (Qivio, page « meublé »)
    vacant: 1.05, // hypothèse du cabinet : certains contrats majorent ou limitent la vacance prolongée
  },
  garanties: {
    incendie: { libelle: "Incendie, explosion", socle: true },
    degatsDesEaux: { libelle: "Dégâts des eaux", socle: true },
    responsabiliteCivile: { libelle: "Responsabilité civile propriétaire", socle: true },
    catastrophesNaturelles: { libelle: "Catastrophes naturelles", socle: true },
    volVandalisme: { libelle: "Vol, vandalisme", socle: false, supplementBas: 10, supplementHaut: 40 },
    perteDeLoyers: { libelle: "Perte de loyers après sinistre", socle: false, supplementBas: 20, supplementHaut: 60 },
    brisDeGlace: { libelle: "Bris de glace", socle: false, supplementBas: 5, supplementHaut: 20 },
  },
} as const;
