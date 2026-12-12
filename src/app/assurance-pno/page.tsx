import type { Metadata } from "next";
import Link from "next/link";
import { COURTIER } from "@/lib/courtier";
import PnoInteractif from "./PnoInteractif";

export const metadata: Metadata = {
  title: "Assurance propriétaire non occupant (PNO) — estimez votre économie | Simupatri",
  description:
    "Propriétaire bailleur : comparez votre assurance PNO à une fourchette de marché indicative et demandez une étude gratuite à un courtier (ORIAS 23003562).",
  alternates: { canonical: "/assurance-pno" },
  openGraph: {
    title: "Assurance PNO : payez-vous trop cher ?",
    description:
      "Simulateur gratuit d'économie potentielle sur votre assurance propriétaire non occupant, puis étude personnalisée par un courtier.",
    url: "https://simupatri.fr/assurance-pno",
    siteName: "Simupatri",
    locale: "fr_FR",
    type: "website",
  },
};

const LEGIFRANCE_9_1 = "https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000028779136";

const sinistres = [
  {
    titre: "Une déclaration simple",
    texte:
      "Vous nous prévenez par e-mail ou en visio, avec photos et documents. Le cabinet vous indique les pièces utiles et transmet le dossier à l'assureur.",
  },
  {
    titre: "Un interlocuteur qui suit le dossier",
    texte:
      "Le cabinet relance l'assureur, vous tient informé et vous aide à lire les propositions d'indemnisation, en lien avec le syndic et votre locataire.",
  },
  {
    titre: "Sans promesse irréaliste",
    texte:
      "La décision d'indemniser et son montant reviennent à l'assureur, selon le contrat. Notre rôle : vous faire choisir les bonnes garanties en amont et défendre votre dossier.",
  },
];

export default function AssurancePnoPage() {
  return (
    <main className="min-h-screen bg-white text-slate-700">
      {/* Nav */}
      <nav className="fixed top-0 w-full bg-primary/95 backdrop-blur-md z-50 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-bold tracking-tight text-white">
            Simu<span className="text-accent-green">patri</span>
          </Link>
          <div className="flex items-center gap-5">
            <a href="#simulateur" className="hidden sm:inline text-sm text-white/80 hover:text-white">
              Simulateur
            </a>
            <a
              href="#etude"
              className="px-4 sm:px-5 py-2 bg-accent-green hover:bg-accent-green-dark text-white text-sm font-semibold rounded-lg transition-colors shadow-md whitespace-nowrap"
            >
              Étude gratuite
            </a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-28 sm:pt-32 pb-14 px-4 sm:px-6 bg-gradient-to-b from-primary via-primary-light to-slate-50">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-block mb-6 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-sm font-medium">
            Propriétaires bailleurs
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-6 text-white">
            Assurance propriétaire non occupant&nbsp;:
            <br />
            <span className="text-accent-orange">payez-vous trop cher&nbsp;?</span>
          </h1>
          <p className="text-lg sm:text-xl text-white/80 mb-8 max-w-2xl mx-auto">
            En une minute, comparez votre prime PNO à une fourchette de marché indicative, à garanties équivalentes.
            Puis, si l&apos;écart vaut le coup, un courtier vérifie pour vous.
          </p>
          <a
            href="#simulateur"
            className="inline-block px-7 py-3.5 bg-accent-green hover:bg-accent-green-dark text-white font-semibold rounded-lg transition-colors shadow-md"
          >
            Estimer mon économie
          </a>
          <p className="mt-4 text-sm text-slate-600">Gratuit, anonyme, sans inscription.</p>
        </div>
      </section>

      {/* Obligation */}
      <section className="px-4 sm:px-6 pb-12 bg-slate-50">
        <div className="max-w-4xl mx-auto bg-white border-l-4 border-accent-orange rounded-2xl p-6 sm:p-8 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-primary mb-3">
            Rappel&nbsp;: la PNO est obligatoire en copropriété
          </h2>
          <p className="text-slate-600 leading-relaxed mb-3">
            Depuis la loi ALUR (loi n°&nbsp;2014-366 du 24 mars 2014, art.&nbsp;58), l&apos;article 9-1 de la loi
            n°&nbsp;65-557 du 10 juillet 1965 impose à chaque copropriétaire, occupant ou non occupant, de
            s&apos;assurer contre les risques de responsabilité civile dont il doit répondre. Un bailleur en
            copropriété doit donc être assuré, même si son locataire l&apos;est aussi.
          </p>
          <p className="text-slate-600 leading-relaxed mb-4">
            L&apos;assurance du locataire (obligatoire au titre de l&apos;article 7 de la loi n°&nbsp;89-462 du 6
            juillet 1989) ne couvre ni le logement vacant ni la responsabilité propre du propriétaire. Pour une maison
            ou un immeuble entier hors copropriété, la PNO n&apos;est pas imposée par la loi mais reste fortement
            recommandée.
          </p>
          <a
            href={LEGIFRANCE_9_1}
            target="_blank"
            rel="noopener"
            className="text-sm text-secondary font-semibold hover:underline"
          >
            Source&nbsp;: article 9-1 de la loi du 10 juillet 1965 sur Légifrance →
          </a>
        </div>
      </section>

      <PnoInteractif />

      {/* Sinistres */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-3 text-primary">Et le jour où il y a un sinistre&nbsp;?</h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              Dégât des eaux chez le voisin du dessous, incendie, logement vandalisé entre deux locataires&nbsp;: vous
              n&apos;êtes pas seul face à l&apos;assureur.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {sinistres.map((s) => (
              <div key={s.titre} className="bg-white border border-secondary-light/40 rounded-2xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-lg font-semibold mb-2 text-primary">{s.titre}</h3>
                <p className="text-slate-500 leading-relaxed text-sm">{s.texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Conformité */}
      <section className="py-12 px-4 sm:px-6 bg-white">
        <div className="max-w-4xl mx-auto text-sm text-slate-500 leading-relaxed space-y-3">
          <h2 className="text-base font-semibold text-primary">Informations réglementaires</h2>
          <p>
            Cette page est éditée par {COURTIER.nom} ({COURTIER.conseiller}), {COURTIER.statut.toLowerCase()},
            immatriculé à l&apos;ORIAS sous le n°&nbsp;{COURTIER.orias} (vérifiable sur{" "}
            <a href="https://www.orias.fr" target="_blank" rel="noopener" className="text-secondary hover:underline">
              orias.fr
            </a>
            ){COURTIER.siren && <>, SIREN {COURTIER.siren}</>}
            {COURTIER.adresse && <>, {COURTIER.adresse}</>}.
          </p>
          <p>
            Le simulateur fournit une estimation indicative fondée sur des données de marché publiques&nbsp;: ce
            n&apos;est ni un devis, ni une offre, ni un conseil personnalisé. Toute souscription est précédée d&apos;un
            recueil de vos besoins et de la remise d&apos;un document de conseil écrit. Aucune souscription
            n&apos;est possible directement en ligne sur ce site.
          </p>
          <p>
            Réclamations&nbsp;: par e-mail à{" "}
            <a href={`mailto:${COURTIER.email}`} className="text-secondary hover:underline">
              {COURTIER.email}
            </a>
            , avec un accusé de réception sous {COURTIER.delaiAccuseReception} et une réponse sous {COURTIER.delaiReponse}.
            {COURTIER.mediateur && <> En l&apos;absence de réponse satisfaisante, médiateur de la consommation&nbsp;: {COURTIER.mediateur}.</>} Autorité de contrôle&nbsp;: ACPR, 4
            place de Budapest, CS 92459, 75436 Paris Cedex 09.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 px-6 bg-primary">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/60">
          <span>
            &copy; {new Date().getFullYear()} Simupatri · {COURTIER.nom}, ORIAS {COURTIER.orias}
          </span>
          <Link href="/" className="hover:text-white">
            Retour à l&apos;accueil Simupatri
          </Link>
        </div>
      </footer>
    </main>
  );
}
