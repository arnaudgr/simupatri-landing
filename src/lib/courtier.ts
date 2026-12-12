/**
 * Coordonnées et mentions du courtier affichées sur les pages assurance.
 * ▸ Un seul endroit à modifier. Les champs laissés vides ("") ne s'affichent pas.
 */
export const COURTIER = {
  nom: "Grandval Conseil",
  conseiller: "Arnaud Grandval",
  statut: "Courtier en assurance et conseiller en gestion de patrimoine",
  orias: "23003562",
  siren: "814 347 035",
  email: "arnaud@grandvalconseil.fr",
  site: "https://www.grandvalconseil.fr",
  /** Page de prise de rendez-vous (visio). Remplacer par un lien Cal.com / Calendly si besoin. */
  rendezVousUrl: "https://www.grandvalconseil.fr/contact",
  /** Adresse postale du cabinet (conformite-core, cabinet.js ; vérifiée le 12/12/2026). */
  adresse: "18 rue Georges Maudouit, 14120 Mondeville",
  /**
   * Médiateur de la consommation pour les activités autres que le conseil en
   * investissements financiers, donc le courtage d'assurance (C. conso. L616-1) :
   * celui de conformite-core et du site grandvalconseil.fr (STATUT.mediateurs).
   */
  mediateur:
    "MÉDIATION CONSOMMATION DÉVELOPPEMENT, Immeuble L’Horizon – Esplanade de France – 3 rue J. Constant Milleret – 42000 Saint-Étienne (www.medconsodev.eu)",
  /** Délais de traitement des réclamations (recommandation ACPR 2022-R-01 ; conformite-core). */
  delaiAccuseReception: "dix jours ouvrables",
  delaiReponse: "deux mois",
};
