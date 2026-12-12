"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { grilleMarcheIndicative } from "@/data/pno/grille-marche-indicative";
import { COURTIER } from "@/lib/courtier";
import {
  GARANTIES,
  ProfilInvalideError,
  estimerEconomie,
  lireGrille,
  type CodeGarantie,
  type ResultatPNO,
  type TypeBien,
} from "@/lib/pno";

// Validée une fois au chargement : une grille mal formée casse le build/les tests, pas l'utilisateur.
const grille = lireGrille(grilleMarcheIndicative);

const LIBELLES_BIEN: Record<TypeBien, string> = {
  appartement: "Appartement en copropriété",
  maison: "Maison",
  immeuble: "Immeuble entier",
};

const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

function Segment<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={name}>
      {options.map((o) => {
        const actif = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onChange(o.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
              actif
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white text-slate-600 border-slate-300 hover:border-secondary"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Champ({ label, htmlFor, children, aide }: { label: string; htmlFor?: string; children: ReactNode; aide?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-primary mb-2">
        {label}
      </label>
      {children}
      {aide && <p className="mt-1.5 text-xs text-slate-500">{aide}</p>}
    </div>
  );
}

const inputClass =
  "w-full px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-primary placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent";

export default function PnoInteractif() {
  // --- Simulateur ---
  const [type, setType] = useState<TypeBien>("appartement");
  const [critere, setCritere] = useState<"surface" | "pieces">("surface");
  const [taille, setTaille] = useState("45");
  const [zone, setZone] = useState("moyenne");
  const [ville, setVille] = useState("");
  const [meuble, setMeuble] = useState(false);
  const [vacant, setVacant] = useState(false);
  const [prime, setPrime] = useState("");
  const [garanties, setGaranties] = useState<CodeGarantie[]>([
    "incendie",
    "degatsDesEaux",
    "responsabiliteCivile",
    "catastrophesNaturelles",
  ]);

  const unite = grille.biens[type].unitePieces === "lots" ? "lots" : "pièces";

  const calcul = useMemo((): { resultat?: ResultatPNO; erreur?: string } => {
    const tailleNum = Number(taille.replace(",", "."));
    const primeNum = Number(prime.replace(",", ".").replace(/\s/g, ""));
    if (prime.trim() === "") return {};
    try {
      return {
        resultat: estimerEconomie(grille, {
          type,
          surfaceM2: critere === "surface" ? tailleNum : undefined,
          pieces: critere === "pieces" ? tailleNum : undefined,
          zone,
          meuble,
          vacant,
          primeActuelle: primeNum,
          garanties,
        }),
      };
    } catch (e) {
      if (e instanceof ProfilInvalideError) return { erreur: e.message };
      throw e;
    }
  }, [type, critere, taille, zone, meuble, vacant, prime, garanties]);

  function basculerGarantie(code: CodeGarantie) {
    setGaranties((g) => (g.includes(code) ? g.filter((c) => c !== code) : [...g, code]));
  }

  const resumeBien = [
    LIBELLES_BIEN[type],
    taille ? `${taille} ${critere === "surface" ? "m²" : unite}` : "",
    ville || grille.zones[zone]?.libelle,
    meuble ? "meublé" : "nu",
    vacant ? "vacant" : "loué",
    prime ? `prime actuelle ${prime} €/an` : "",
  ]
    .filter(Boolean)
    .join(", ");

  // --- Demande d'étude ---
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [tel, setTel] = useState("");
  const [bien, setBien] = useState("");
  const [consentement, setConsentement] = useState(false);
  const [envoye, setEnvoye] = useState(false);

  function preremplirEtDefiler() {
    setBien(resumeBien);
    document.getElementById("etude")?.scrollIntoView({ behavior: "smooth" });
  }

  function envoyer(e: FormEvent) {
    e.preventDefault();
    const r = calcul.resultat;
    const lignes = [
      "Bonjour,",
      "",
      "Je souhaite une étude gratuite de mon assurance propriétaire non occupant (PNO).",
      "",
      `Nom : ${nom}`,
      `E-mail : ${email}`,
      `Téléphone : ${tel || "non renseigné"}`,
      `Bien concerné : ${bien}`,
      "",
      "Garanties actuelles déclarées : " +
        (garanties.length ? garanties.map((c) => grille.garanties[c].libelle).join(", ") : "aucune"),
      r
        ? `Estimation SimuPatri (fourchette de marché indicative) : prime de marché ${euros(r.primeMarche.basse)} à ${euros(
            r.primeMarche.haute,
          )}/an ; économie potentielle ${euros(r.economie.basse)} à ${euros(r.economie.haute)}/an.`
        : "Pas d'estimation réalisée.",
      "",
      "J'accepte que mes données soient utilisées par Grandval Conseil pour répondre à cette demande.",
    ];
    const url = `mailto:${COURTIER.email}?subject=${encodeURIComponent(
      "Demande d'étude assurance PNO",
    )}&body=${encodeURIComponent(lignes.join("\n"))}`;
    window.location.href = url;
    setEnvoye(true);
  }

  const r = calcul.resultat;

  return (
    <>
      {/* Simulateur */}
      <section id="simulateur" className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-50 scroll-mt-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold mb-3 text-primary">Estimez votre économie potentielle</h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              Comparez votre prime actuelle à une fourchette de marché indicative, à garanties équivalentes.
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-6 lg:gap-8 items-start">
            <form
              className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-sm space-y-6"
              onSubmit={(e) => e.preventDefault()}
            >
              <Champ label="Type de bien">
                <Segment<TypeBien>
                  name="Type de bien"
                  value={type}
                  onChange={setType}
                  options={(Object.keys(LIBELLES_BIEN) as TypeBien[]).map((t) => ({ value: t, label: LIBELLES_BIEN[t] }))}
                />
              </Champ>

              <div className="grid sm:grid-cols-2 gap-5">
                <Champ label="Taille du bien" htmlFor="pno-taille">
                  <div className="flex gap-2">
                    <input
                      id="pno-taille"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      value={taille}
                      onChange={(e) => setTaille(e.target.value)}
                      className={inputClass}
                    />
                    <select
                      aria-label="Unité"
                      value={critere}
                      onChange={(e) => setCritere(e.target.value as "surface" | "pieces")}
                      className="px-3 py-2.5 rounded-lg bg-white border border-slate-300 text-primary focus:outline-none focus:ring-2 focus:ring-secondary"
                    >
                      <option value="surface">m²</option>
                      <option value="pieces">{unite}</option>
                    </select>
                  </div>
                </Champ>
                <Champ label="Prime actuelle (€ / an, TTC)" htmlFor="pno-prime" aide="Montant indiqué sur votre avis d'échéance.">
                  <input
                    id="pno-prime"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    placeholder="ex. 220"
                    value={prime}
                    onChange={(e) => setPrime(e.target.value)}
                    className={inputClass}
                  />
                  {r && (
                    <a href="#resultat-pno" className="lg:hidden mt-2 inline-block text-sm font-semibold text-secondary">
                      {r.economie.haute > 0
                        ? `Économie potentielle : ${euros(r.economie.basse)} à ${euros(r.economie.haute)} / an ↓`
                        : "Pas d'économie apparente : voir le détail ↓"}
                    </a>
                  )}
                </Champ>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <Champ label="Zone" htmlFor="pno-zone">
                  <select id="pno-zone" value={zone} onChange={(e) => setZone(e.target.value)} className={inputClass}>
                    {Object.entries(grille.zones).map(([code, z]) => (
                      <option key={code} value={code}>
                        {z.libelle}
                      </option>
                    ))}
                  </select>
                </Champ>
                <Champ label="Ville (facultatif)" htmlFor="pno-ville" aide="Transmise uniquement si vous demandez une étude.">
                  <input
                    id="pno-ville"
                    type="text"
                    placeholder="ex. Cherbourg-en-Cotentin"
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    className={inputClass}
                  />
                </Champ>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <Champ label="Location">
                  <Segment
                    name="Meublé ou nu"
                    value={meuble ? "meuble" : "nu"}
                    onChange={(v) => setMeuble(v === "meuble")}
                    options={[
                      { value: "nu", label: "Nue" },
                      { value: "meuble", label: "Meublée" },
                    ]}
                  />
                </Champ>
                <Champ label="Situation actuelle">
                  <Segment
                    name="Loué ou vacant"
                    value={vacant ? "vacant" : "loue"}
                    onChange={(v) => setVacant(v === "vacant")}
                    options={[
                      { value: "loue", label: "Loué" },
                      { value: "vacant", label: "Vacant" },
                    ]}
                  />
                </Champ>
              </div>

              <fieldset>
                <legend className="block text-sm font-semibold text-primary mb-2">Garanties de votre contrat actuel</legend>
                <div className="grid sm:grid-cols-2 gap-2">
                  {GARANTIES.map((code) => {
                    const g = grille.garanties[code];
                    return (
                      <label
                        key={code}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg border border-slate-200 hover:border-secondary-light cursor-pointer text-sm text-slate-600"
                      >
                        <input
                          type="checkbox"
                          checked={garanties.includes(code)}
                          onChange={() => basculerGarantie(code)}
                          className="w-4 h-4 accent-secondary"
                        />
                        <span>
                          {g.libelle}
                          {!g.socle && <span className="text-slate-400"> (option)</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </form>

            {/* Résultat */}
            <aside id="resultat-pno" className="lg:col-span-2 lg:sticky lg:top-24 scroll-mt-24" aria-live="polite">
              <div className="bg-primary text-white rounded-2xl p-6 sm:p-8 shadow-lg">
                <p className="text-xs uppercase tracking-wider text-white/60 font-semibold mb-4">Résultat indicatif</p>
                {calcul.erreur && <p className="text-accent-orange">{calcul.erreur}</p>}
                {!calcul.erreur && !r && (
                  <p className="text-white/80">
                    Indiquez votre prime annuelle actuelle pour voir la fourchette d&apos;économie potentielle.
                  </p>
                )}
                {r && (
                  <>
                    <p className="text-sm text-white/70">Économie potentielle estimée</p>
                    {r.economie.haute > 0 ? (
                      <p className="text-3xl sm:text-4xl font-extrabold text-accent-orange mt-1 mb-1">
                        {euros(r.economie.basse)} à {euros(r.economie.haute)}
                        <span className="text-base font-semibold text-white/70"> / an</span>
                      </p>
                    ) : (
                      <p className="text-2xl font-bold text-white mt-1 mb-1">Pas d&apos;économie apparente</p>
                    )}
                    <p className="text-sm text-white/70 mb-5">
                      Prime de marché estimée à garanties équivalentes : {euros(r.primeMarche.basse)} à{" "}
                      {euros(r.primeMarche.haute)} / an.
                    </p>

                    {r.primeDejaBasse && (
                      <p className="text-sm bg-white/10 rounded-lg p-3 mb-4">
                        Votre prime est déjà sous la fourchette de marché. L&apos;enjeu est plutôt de vérifier vos
                        garanties, plafonds et franchises.
                      </p>
                    )}
                    {r.garantiesSocleManquantes.length > 0 && (
                      <p className="text-sm bg-accent-orange/15 border border-accent-orange/40 rounded-lg p-3 mb-4">
                        Garanties de base non cochées :{" "}
                        {r.garantiesSocleManquantes.map((c) => grille.garanties[c].libelle.toLowerCase()).join(", ")}.
                        Elles sont incluses dans la fourchette : à vérifier sur votre contrat.
                      </p>
                    )}
                    <p className="text-sm font-semibold text-white border-t border-white/15 pt-4">
                      {r.economie.haute > 0
                        ? "Une étude personnalisée est nécessaire pour confirmer cette économie."
                        : "Une étude personnalisée reste utile pour vérifier que vos garanties sont adaptées."}
                    </p>
                  </>
                )}
                <div className="mt-6 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={preremplirEtDefiler}
                    className="w-full px-5 py-3 bg-accent-green hover:bg-accent-green-dark text-white font-semibold rounded-lg transition-colors shadow-md cursor-pointer"
                  >
                    Demander une étude gratuite
                  </button>
                  <a
                    href={COURTIER.rendezVousUrl}
                    target="_blank"
                    rel="noopener"
                    className="w-full text-center px-5 py-3 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-lg transition-colors"
                  >
                    Prendre rendez-vous en visio
                  </a>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500 px-1">
                Estimation fondée sur une fourchette de marché indicative ({grille.dateReference}), pas sur des tarifs
                d&apos;assureurs partenaires. Ce n&apos;est ni un devis ni une offre.
              </p>
            </aside>
          </div>
        </div>
      </section>

      {/* Comment fonctionne ce simulateur */}
      <section className="px-4 sm:px-6 pb-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <details className="group bg-white border border-slate-200 rounded-2xl shadow-sm">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 sm:p-6 font-semibold text-primary">
              Comment fonctionne ce simulateur
              <svg
                className="w-5 h-5 text-secondary transition-transform group-open:rotate-180 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </summary>
            <div className="px-5 sm:px-6 pb-6 text-sm text-slate-600 leading-relaxed space-y-5">
              <div>
                <h3 className="font-semibold text-primary mb-1.5">Hypothèses</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Prime de base par type de bien et tranche de surface (ou de pièces / lots), pour les garanties
                    socle : incendie, dégâts des eaux, responsabilité civile, catastrophes naturelles.
                  </li>
                  <li>
                    Coefficients appliqués : zone ({Object.values(grille.zones)
                      .map((z) => `${z.libelle.split(" (")[0]} ×${String(z.coefficient).replace(".", ",")}`)
                      .join(" ; ")}
                    ), location meublée (×{String(grille.coefficients.meuble).replace(".", ",")}), bien vacant (×
                    {String(grille.coefficients.vacant).replace(".", ",")}).
                  </li>
                  <li>
                    Options ajoutées seulement si votre contrat actuel les comprend (pour comparer à garanties
                    équivalentes) :{" "}
                    {GARANTIES.filter((c) => !grille.garanties[c].socle)
                      .map((c) => {
                        const g = grille.garanties[c];
                        return g.socle ? "" : `${g.libelle.toLowerCase()} (+${g.supplementBas} à ${g.supplementHaut} €)`;
                      })
                      .join(", ")}
                    .
                  </li>
                  <li>
                    Économie basse = prime actuelle − prime de marché haute ; économie haute = prime actuelle − prime de
                    marché basse ; jamais négative, arrondie à 5 €.
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-primary mb-1.5">Sources de la fourchette de marché</h3>
                <ul className="list-disc pl-5 space-y-1">
                  {grille.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener nofollow" className="text-secondary hover:underline">
                        {s.titre}
                      </a>{" "}
                      <span className="text-slate-400">(consulté le {s.consulte.split("-").reverse().join("/")})</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2">
                  Les suppléments d&apos;options et le coefficient « vacant » sont des hypothèses prudentes du cabinet,
                  faute de chiffres publics fiables.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-primary mb-1.5">Limites</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Ce ne sont pas des tarifs d&apos;assureurs : la prime réelle dépend de l&apos;adresse exacte, de
                    l&apos;étage, de l&apos;année de construction, de la sinistralité passée, des plafonds, des
                    franchises et du contrat de la copropriété.
                  </li>
                  <li>
                    Une prime plus basse peut cacher des garanties moins protectrices : l&apos;économie n&apos;a de sens
                    qu&apos;à couverture comparable.
                  </li>
                  <li>
                    Les immeubles de forte valeur, locaux commerciaux, locations saisonnières et biens à risque
                    particulier nécessitent un devis sur mesure.
                  </li>
                  <li>Aucune donnée saisie dans le simulateur n&apos;est enregistrée ni transmise.</li>
                </ul>
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* Demande d'étude */}
      <section id="etude" className="py-16 sm:py-20 px-4 sm:px-6 bg-white scroll-mt-20">
        <div className="max-w-5xl mx-auto grid md:grid-cols-5 gap-8 items-start">
          <div className="md:col-span-2">
            <h2 className="text-3xl font-bold mb-4 text-primary">Demander une étude gratuite</h2>
            <p className="text-slate-500 mb-6">
              Le cabinet compare votre contrat actuel à des offres du marché, à garanties au moins équivalentes. Vous
              recevez une réponse écrite, sans engagement.
            </p>
            <ol className="space-y-3 text-sm text-slate-600">
              {[
                "Recueil de vos besoins et de votre contrat actuel",
                "Comparaison et document de conseil écrit",
                "Vous décidez : aucune souscription en ligne, rien n'est signé sans vous",
              ].map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-secondary/10 text-secondary text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
            <a
              href={COURTIER.rendezVousUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex mt-6 items-center gap-2 text-secondary font-semibold hover:underline"
            >
              Préférez un échange ? Prendre rendez-vous en visio →
            </a>
          </div>

          <div className="md:col-span-3">
            {envoye ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
                <p className="text-accent-green-dark font-semibold text-lg mb-2">Votre messagerie s&apos;ouvre…</p>
                <p className="text-slate-600 text-sm">
                  Le message est prérempli : il vous suffit de l&apos;envoyer. Si rien ne s&apos;ouvre, écrivez
                  directement à{" "}
                  <a className="text-secondary hover:underline" href={`mailto:${COURTIER.email}`}>
                    {COURTIER.email}
                  </a>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setEnvoye(false)}
                  className="mt-4 text-sm text-secondary hover:underline cursor-pointer"
                >
                  Modifier ma demande
                </button>
              </div>
            ) : (
              <form
                onSubmit={envoyer}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-5"
              >
                <div className="grid sm:grid-cols-2 gap-5">
                  <Champ label="Nom" htmlFor="etude-nom">
                    <input id="etude-nom" required autoComplete="name" value={nom} onChange={(e) => setNom(e.target.value)} className={inputClass} />
                  </Champ>
                  <Champ label="E-mail" htmlFor="etude-email">
                    <input
                      id="etude-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </Champ>
                </div>
                <Champ label="Téléphone (facultatif)" htmlFor="etude-tel">
                  <input id="etude-tel" type="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} className={inputClass} />
                </Champ>
                <Champ label="Bien concerné" htmlFor="etude-bien" aide="Prérempli depuis le simulateur si vous l'avez utilisé.">
                  <textarea
                    id="etude-bien"
                    required
                    rows={3}
                    placeholder="ex. T2 de 45 m² à Nantes, loué nu, prime actuelle 220 €/an"
                    value={bien}
                    onChange={(e) => setBien(e.target.value)}
                    className={inputClass}
                  />
                </Champ>
                <label className="flex items-start gap-3 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    required
                    checked={consentement}
                    onChange={(e) => setConsentement(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-secondary shrink-0"
                  />
                  <span>
                    J&apos;accepte que {COURTIER.nom} utilise ces informations pour répondre à ma demande d&apos;étude.
                    Elles ne sont ni revendues ni utilisées à d&apos;autres fins. Vous pouvez demander leur accès, leur
                    rectification ou leur suppression à tout moment à {COURTIER.email}.
                  </span>
                </label>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3 bg-accent-green hover:bg-accent-green-dark text-white font-semibold rounded-lg transition-colors shadow-md cursor-pointer"
                >
                  Envoyer ma demande d&apos;étude
                </button>
                <p className="text-xs text-slate-500">
                  L&apos;envoi ouvre votre messagerie avec un e-mail prérempli adressé à {COURTIER.email} : rien
                  n&apos;est stocké sur ce site.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
