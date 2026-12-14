/**
 * Heavy generator services across East Africa (owner directive 2026-12-14): overhauls, automatic changeover panels
 * and synchronising for sets of 200 to 3,000 kVA, all makes, for mines, quarries and large industry.
 * Owner answers 2026-12-14: proven in Kenya, new abroad (no claim of past jobs outside Kenya); low-voltage panels up
 * to 5,000 A; English and French pages. One source for both languages so the two pages never disagree.
 */

/** Full-load current of a three-phase set: I = S / (sqrt(3) x V). */
export function fullLoadAmps(kva: number, volts = 400): number {
  return (kva * 1000) / (Math.sqrt(3) * volts);
}

/** Standard low-voltage frame ratings (A) for changeover and synchronising panels, up to our 5,000 A limit. */
export const FRAMES = [400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000] as const;

/** Smallest standard frame at or above the full-load current, or null above 5,000 A. */
export function frameFor(amps: number): number | null {
  return FRAMES.find((f) => f >= amps) ?? null;
}

export const SIZES_KVA = [200, 250, 500, 800, 1000, 1250, 1500, 2000, 2500, 3000] as const;

export type Lang = 'en' | 'fr';

export const PATHS: Record<Lang, string> = {
  en: '/east-africa/heavy-generators',
  fr: '/east-africa/groupes-electrogenes',
};

export interface Country { name: string; docs: string; sites: string }
export interface Section { title: string; intro?: string; items: [string, string][] }

export interface Copy {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  kicker: string;
  lead: string[];
  basis: string;
  services: Section[];
  sizingTitle: string;
  sizingIntro: string;
  sizingHead: [string, string, string];
  sizingNote: string;
  sitesTitle: string;
  sites: [string, string][];
  countriesTitle: string;
  countriesIntro: string;
  countriesHead: [string, string, string];
  countries: Country[];
  stepsTitle: string;
  steps: [string, string][];
  sendTitle: string;
  send: string[];
  termsTitle: string;
  terms: string[];
  ctaTitle: string;
  ctaText: string;
  call: string;
  contact: string;
  related: [string, string][];
  otherLang: string;
}

const EN: Copy = {
  metaTitle: 'Generator Overhaul & Synchronising, East Africa',
  metaDescription:
    'Overhauls, automatic changeover panels and synchronising for 200 to 3,000 kVA generators of all makes, for mines, quarries and large industry in Tanzania, Uganda, Rwanda, Burundi, DR Congo, South Sudan, Ethiopia, Somaliland, Djibouti and Eritrea. Engineers travel from Kenya.',
  h1: 'Heavy generators across East Africa: overhaul, changeover and synchronising',
  kicker: '200 to 3,000 kVA · all makes · mines, quarries and large industry',
  lead: [
    'We overhaul large diesel generator sets, build automatic changeover panels and synchronise sets to share one load. We do this work in Kenya on sets from 200 to 3,000 kVA, of all makes.',
    'For sites in Tanzania, Uganda, Rwanda, Burundi, DR Congo, South Sudan, Ethiopia, Somaliland, Djibouti and Eritrea, our engineers travel from Kenya to your site with their tools and test equipment.',
  ],
  basis: 'This is a new service outside Kenya: we do not list past jobs in these countries. Ask us for Kenyan references on sets of the size you run.',
  services: [
    {
      title: 'Engine overhauls',
      intro: 'Chosen from the readings, not the calendar alone: oil consumption, blow-by, compression or cylinder leakage, oil analysis and the hours the engine maker sets.',
      items: [
        ['Top-end overhaul', 'Cylinder heads, valves, seats and guides, injectors, rocker gear and valve clearances.'],
        ['In-frame overhaul', 'Liners, pistons, rings, connecting-rod and main bearings, oil pump and seals, with the block left on its base.'],
        ['Out-of-frame overhaul', 'Full strip-down in a workshop: crankshaft measured and reground or renewed, block and bores measured, every wear part renewed.'],
        ['Fuel, air and cooling', 'Injectors and pumps tested and calibrated, turbochargers and charge-air coolers, radiators and heat exchangers cleaned and pressure-tested.'],
        ['Governor and controls', 'Electronic engine controls, actuators and speed sensing checked and set to the engine maker\'s figures.'],
      ],
    },
    {
      title: 'Alternator work',
      items: [
        ['Insulation testing and drying', 'Insulation resistance and polarisation index measured, windings dried out after flooding or long standing.'],
        ['Rewinding', 'Main stator, rotor and exciter rewinds, with the winding data recorded before strip-down.'],
        ['Excitation', 'Rotating diodes, surge suppressor, AVR and permanent-magnet exciter tested and replaced where needed.'],
        ['Bearings and alignment', 'Bearings renewed, the coupling and alignment to the engine checked.'],
      ],
    },
    {
      title: 'Automatic changeover panels',
      intro: 'Low-voltage (400 V) panels built up to 5,000 A, enough for one 3,000 kVA set.',
      items: [
        ['Mains to generator', 'Automatic changeover with mechanical and electrical interlocks, so the generator and the mains can never close together.'],
        ['Generator to generator', 'Duty and standby sets, with automatic start of the standby set on a fault.'],
        ['Controls', 'Mains failure detection, start delays, cooling-down run, and changeover back when the mains has been healthy for a set time.'],
        ['Upgrades', 'Old or failed changeover panels replaced, and manual changeovers converted to automatic.'],
      ],
    },
    {
      title: 'Synchronising and load sharing',
      items: [
        ['Sets on a common bus', 'Two or more sets, also of different makes and sizes, sharing kW and kVAr in proportion to their rating.'],
        ['Load-demand start and stop', 'Sets start and stop with the load so the running sets stay well loaded.'],
        ['Controller retrofits', 'Modern synchronising controllers fitted to older sets.'],
        ['Protection', 'Reverse power, over-current, earth fault and loss of excitation, set and proved by test before handover.'],
        ['Commissioning', 'Phase-sequence and dead-bus checks, synchronising with breakers open, then load steps or a load bank.'],
      ],
    },
  ],
  sizingTitle: 'Panel size for each generator size (400 V)',
  sizingIntro: 'Full-load current I = kVA × 1,000 ÷ (1.732 × 400 V). The panel is built on the next standard frame at or above it.',
  sizingHead: ['Generator (kVA)', 'Full-load current at 400 V (A)', 'Panel frame (A)'],
  sizingNote: 'In hot plant rooms, or where the panel stands in the sun, switchgear is derated and the design may move up one frame. The final rating is fixed in the panel design for your site.',
  sitesTitle: 'What mines, quarries and large plants need',
  sites: [
    ['Motor starting', 'Crushers, mills, conveyors and pumps started direct-on-line draw several times their full-load current (commonly 6 to 8 times). The set is sized for the starting kVA, or soft starters and variable-speed drives are used.'],
    ['Drive harmonics', 'Variable-speed drives distort the voltage and heat the alternator. We check the alternator rating against the drive load, and a permanent-magnet exciter keeps the AVR supplied cleanly.'],
    ['Altitude and heat', 'Engines and alternators lose output at altitude and in high ambient temperature. High plateau sites and hot coastal sites are rated from the engine and alternator makers\' derating figures.'],
    ['Dust', 'Air filtration, radiator cores and alternator air paths need cleaning far more often at crushers and open pits.'],
    ['Long running hours', 'Prime and continuous duty sets run thousands of hours a year: overhauls are planned on hours and readings, with the parts on site before the set comes down.'],
    ['Fuel quality', 'Water and dirt in fuel are common at remote sites: fuel filtration, water separation and tank housekeeping protect the injection system.'],
  ],
  countriesTitle: 'Where we travel',
  countriesIntro: 'All of these countries run at 50 Hz. Low-voltage supplies vary between countries and sites, so we confirm the voltage at the survey.',
  countriesHead: ['Country', 'Reports and documents', 'Typical sites'],
  countries: [
    { name: 'Tanzania', docs: 'English', sites: 'Gold mines, quarries, cement plants, factories and ports' },
    { name: 'Uganda', docs: 'English', sites: 'Factories, cement and steel plants, oil and gas developments' },
    { name: 'Rwanda', docs: 'English or French', sites: 'Mines, factories, hotels and hospitals' },
    { name: 'Burundi', docs: 'French', sites: 'Factories, breweries and hospitals' },
    { name: 'DR Congo', docs: 'French', sites: 'Copper and cobalt mines and processing plants in the south' },
    { name: 'South Sudan', docs: 'English', sites: 'Oil fields, hospitals, hotels and compounds' },
    { name: 'Ethiopia', docs: 'English', sites: 'Industrial parks, cement plants and factories' },
    { name: 'Somaliland', docs: 'English', sites: 'Port, telecoms and factories' },
    { name: 'Djibouti', docs: 'French or English', sites: 'Port and free-zone logistics, telecom sites' },
    { name: 'Eritrea', docs: 'English', sites: 'Mines and factories' },
  ],
  stepsTitle: 'How a job outside Kenya runs',
  steps: [
    ['1. Send the details', 'Nameplate photos and readings (list below). We review them and tell you what we think is wrong and what is needed.'],
    ['2. Survey', 'Where the photos and readings are not enough, an engineer visits the site first.'],
    ['3. Written quotation', 'Scope, parts, mobilisation, who clears parts through customs, and the cost and turnaround, all confirmed in writing before any work starts.'],
    ['4. Paperwork', 'Before we travel we confirm the work permit, visa and tools import rules for your country with you, and the site access and safety induction.'],
    ['5. Work on site', 'Measurements recorded at every step, against the maker\'s figures.'],
    ['6. Test and handover', 'Load test or load bank, test sheets, the settings record, and a briefing for your site electricians.'],
  ],
  sendTitle: 'What to send us',
  send: [
    'Photos of the engine, alternator and controller nameplates',
    'Running hours, and what the set does (standby, prime or continuous)',
    'The fault, alarm codes and recent readings (oil pressure, temperatures, kW, kVAr, voltage, frequency)',
    'Oil analysis reports, if you have them',
    'The single-line diagram, or a photo of the switchboard and changeover',
    'The site, its altitude and the hottest ambient temperature',
  ],
  termsTitle: 'Warranty and terms',
  terms: [
    'Rewinding and repair workmanship: 6 months.',
    'New and used generators we supply: 2 years.',
    'Changeover and synchronising panels: the warranty is stated on the quotation.',
    'Cost and turnaround are confirmed in writing before work starts.',
  ],
  ctaTitle: 'Talk to an engineer',
  ctaText: 'Send the nameplate photos and readings, and we will reply with what is needed and the next step.',
  call: 'Call +254 768 860 665',
  contact: 'Send the details',
  related: [
    ['/services/generator-synchronisation', 'Generator synchronising: how it works'],
    ['/generator-oracle', 'Generator Oracle: fault codes and workshop manual'],
    ['/africa/mining', 'Power for mining sites'],
    ['/east-africa', 'East Africa'],
  ],
  otherLang: 'Version française',
};

const FR: Copy = {
  metaTitle: 'Groupes électrogènes : révision, Afrique de l\'Est',
  metaDescription:
    'Révisions, inverseurs de source automatiques et couplage de groupes électrogènes de 200 à 3 000 kVA, toutes marques, pour mines, carrières et grandes industries : Burundi, RD Congo, Djibouti, Rwanda, Tanzanie, Ouganda, Soudan du Sud, Éthiopie, Somaliland, Érythrée. Ingénieurs venant du Kenya.',
  h1: 'Groupes électrogènes de forte puissance en Afrique de l\'Est : révision, inverseurs de source et couplage',
  kicker: '200 à 3 000 kVA · toutes marques · mines, carrières et grandes industries',
  lead: [
    'Nous révisons les groupes électrogènes diesel de forte puissance, fabriquons des armoires d\'inversion de source automatiques et couplons des groupes pour qu\'ils alimentent ensemble une même charge. Nous réalisons ces travaux au Kenya sur des groupes de 200 à 3 000 kVA, de toutes marques.',
    'Pour les sites au Burundi, en RD Congo, à Djibouti, au Rwanda, en Tanzanie, en Ouganda, au Soudan du Sud, en Éthiopie, au Somaliland et en Érythrée, nos ingénieurs se déplacent depuis le Kenya jusqu\'à votre site avec leurs outils et leurs appareils de mesure.',
  ],
  basis: 'Ce service est nouveau hors du Kenya : nous n\'annonçons pas de chantiers passés dans ces pays. Demandez-nous des références au Kenya sur des groupes de la puissance que vous exploitez.',
  services: [
    {
      title: 'Révision des moteurs',
      intro: 'Décidée d\'après les mesures, pas seulement le calendrier : consommation d\'huile, gaz de carter, compression ou fuite des cylindres, analyse d\'huile et les heures fixées par le constructeur du moteur.',
      items: [
        ['Révision du haut moteur', 'Culasses, soupapes, sièges et guides, injecteurs, culbuterie et jeux aux soupapes.'],
        ['Révision sur place (in-frame)', 'Chemises, pistons, segments, coussinets de bielle et de palier, pompe à huile et joints, le bloc restant sur son châssis.'],
        ['Révision complète en atelier', 'Démontage complet : vilebrequin mesuré puis rectifié ou remplacé, bloc et alésages mesurés, toutes les pièces d\'usure remplacées.'],
        ['Carburant, air et refroidissement', 'Injecteurs et pompes testés et calibrés, turbocompresseurs et refroidisseurs d\'air de suralimentation, radiateurs et échangeurs nettoyés et éprouvés en pression.'],
        ['Régulation et commandes', 'Commandes électroniques du moteur, actionneurs et capteurs de vitesse contrôlés et réglés selon les valeurs du constructeur.'],
      ],
    },
    {
      title: 'Travaux sur l\'alternateur',
      items: [
        ['Mesure et séchage de l\'isolement', 'Résistance d\'isolement et indice de polarisation mesurés, bobinages séchés après une inondation ou un long arrêt.'],
        ['Rebobinage', 'Rebobinage du stator principal, du rotor et de l\'excitatrice, les données de bobinage étant relevées avant le démontage.'],
        ['Excitation', 'Diodes tournantes, varistance, régulateur de tension (AVR) et excitatrice à aimants permanents testés et remplacés si nécessaire.'],
        ['Roulements et alignement', 'Roulements remplacés, accouplement et alignement avec le moteur contrôlés.'],
      ],
    },
    {
      title: 'Armoires d\'inversion de source automatiques',
      intro: 'Armoires basse tension (400 V) fabriquées jusqu\'à 5 000 A, ce qui suffit pour un groupe de 3 000 kVA.',
      items: [
        ['Réseau vers groupe', 'Inversion automatique avec verrouillages mécanique et électrique : le groupe et le réseau ne peuvent jamais être fermés ensemble.'],
        ['Groupe vers groupe', 'Groupe en service et groupe en secours, avec démarrage automatique du groupe de secours en cas de défaut.'],
        ['Commandes', 'Détection de la coupure réseau, temporisations de démarrage, marche de refroidissement, et retour sur le réseau après une durée réglée de réseau stable.'],
        ['Modernisation', 'Remplacement des inverseurs anciens ou en panne, et automatisation des inverseurs manuels.'],
      ],
    },
    {
      title: 'Couplage et partage de charge',
      items: [
        ['Groupes sur un même jeu de barres', 'Deux groupes ou plus, même de marques et de puissances différentes, se partageant les kW et les kVAr au prorata de leur puissance.'],
        ['Démarrage et arrêt selon la charge', 'Les groupes démarrent et s\'arrêtent avec la charge pour que les groupes en marche restent bien chargés.'],
        ['Remplacement des contrôleurs', 'Contrôleurs de couplage modernes installés sur des groupes anciens.'],
        ['Protections', 'Retour de puissance, surintensité, défaut à la terre et perte d\'excitation, réglées et vérifiées par essai avant la réception.'],
        ['Mise en service', 'Contrôle de l\'ordre des phases et de la fermeture sur barres hors tension, couplage disjoncteurs ouverts, puis paliers de charge ou banc de charge.'],
      ],
    },
  ],
  sizingTitle: 'Calibre de l\'armoire pour chaque puissance de groupe (400 V)',
  sizingIntro: 'Courant à pleine charge I = kVA × 1 000 ÷ (1,732 × 400 V). L\'armoire est construite sur le calibre normalisé immédiatement supérieur ou égal.',
  sizingHead: ['Groupe (kVA)', 'Courant à pleine charge sous 400 V (A)', 'Calibre de l\'armoire (A)'],
  sizingNote: 'Dans un local chaud, ou si l\'armoire est en plein soleil, l\'appareillage est déclassé et la conception peut passer au calibre supérieur. Le calibre définitif est fixé lors de la conception de l\'armoire pour votre site.',
  sitesTitle: 'Ce dont ont besoin les mines, carrières et grandes usines',
  sites: [
    ['Démarrage des moteurs', 'Les concasseurs, broyeurs, convoyeurs et pompes démarrés en direct appellent plusieurs fois leur courant nominal (couramment 6 à 8 fois). Le groupe est dimensionné pour les kVA de démarrage, ou l\'on utilise des démarreurs progressifs et des variateurs de vitesse.'],
    ['Harmoniques des variateurs', 'Les variateurs de vitesse déforment la tension et échauffent l\'alternateur. Nous vérifions la puissance de l\'alternateur par rapport à la charge des variateurs, et une excitatrice à aimants permanents alimente proprement l\'AVR.'],
    ['Altitude et chaleur', 'Les moteurs et les alternateurs perdent de la puissance en altitude et par forte température ambiante. Les sites de haut plateau et les sites côtiers chauds sont dimensionnés selon les valeurs de déclassement des constructeurs du moteur et de l\'alternateur.'],
    ['Poussière', 'Filtration de l\'air, faisceaux de radiateur et circuits d\'air de l\'alternateur doivent être nettoyés bien plus souvent près des concasseurs et dans les mines à ciel ouvert.'],
    ['Nombre d\'heures élevé', 'Les groupes en service principal ou continu tournent des milliers d\'heures par an : les révisions sont planifiées selon les heures et les mesures, avec les pièces sur site avant l\'arrêt du groupe.'],
    ['Qualité du carburant', 'L\'eau et les impuretés dans le gazole sont fréquentes sur les sites isolés : filtration, séparation de l\'eau et entretien des cuves protègent le système d\'injection.'],
  ],
  countriesTitle: 'Où nous nous déplaçons',
  countriesIntro: 'Tous ces pays fonctionnent en 50 Hz. Les tensions basse tension varient selon les pays et les sites : nous confirmons la tension lors de la visite.',
  countriesHead: ['Pays', 'Rapports et documents', 'Sites types'],
  countries: [
    { name: 'Burundi', docs: 'Français', sites: 'Usines, brasseries et hôpitaux' },
    { name: 'RD Congo', docs: 'Français', sites: 'Mines de cuivre et de cobalt et usines de traitement dans le sud' },
    { name: 'Djibouti', docs: 'Français ou anglais', sites: 'Port et logistique de zone franche, sites de télécommunications' },
    { name: 'Rwanda', docs: 'Français ou anglais', sites: 'Mines, usines, hôtels et hôpitaux' },
    { name: 'Tanzanie', docs: 'Anglais', sites: 'Mines d\'or, carrières, cimenteries, usines et ports' },
    { name: 'Ouganda', docs: 'Anglais', sites: 'Usines, cimenteries et aciéries, projets pétroliers et gaziers' },
    { name: 'Soudan du Sud', docs: 'Anglais', sites: 'Champs pétroliers, hôpitaux, hôtels et bases' },
    { name: 'Éthiopie', docs: 'Anglais', sites: 'Parcs industriels, cimenteries et usines' },
    { name: 'Somaliland', docs: 'Anglais', sites: 'Port, télécommunications et usines' },
    { name: 'Érythrée', docs: 'Anglais', sites: 'Mines et usines' },
  ],
  stepsTitle: 'Déroulement d\'une intervention hors du Kenya',
  steps: [
    ['1. Envoyez les informations', 'Photos des plaques signalétiques et relevés (liste ci-dessous). Nous les analysons et vous indiquons la panne probable et les travaux nécessaires.'],
    ['2. Visite', 'Si les photos et les relevés ne suffisent pas, un ingénieur se rend d\'abord sur le site.'],
    ['3. Devis écrit', 'Périmètre, pièces, mobilisation, qui dédouane les pièces, ainsi que le coût et le délai, le tout confirmé par écrit avant le début des travaux.'],
    ['4. Formalités', 'Avant le déplacement, nous confirmons avec vous les règles de permis de travail, de visa et d\'importation des outils de votre pays, ainsi que l\'accès au site et l\'accueil sécurité.'],
    ['5. Travaux sur site', 'Mesures relevées à chaque étape et comparées aux valeurs du constructeur.'],
    ['6. Essais et réception', 'Essai en charge ou au banc de charge, fiches d\'essai, relevé des réglages, et une présentation à vos électriciens de site.'],
  ],
  sendTitle: 'Ce qu\'il faut nous envoyer',
  send: [
    'Photos des plaques signalétiques du moteur, de l\'alternateur et du contrôleur',
    'Heures de marche, et le service du groupe (secours, principal ou continu)',
    'La panne, les codes d\'alarme et les relevés récents (pression d\'huile, températures, kW, kVAr, tension, fréquence)',
    'Les rapports d\'analyse d\'huile, si vous en avez',
    'Le schéma unifilaire, ou une photo du tableau et de l\'inverseur',
    'Le site, son altitude et la température ambiante la plus élevée',
  ],
  termsTitle: 'Garantie et conditions',
  terms: [
    'Main-d\'œuvre de rebobinage et de réparation : 6 mois.',
    'Groupes électrogènes neufs et d\'occasion que nous fournissons : 2 ans.',
    'Armoires d\'inversion de source et de couplage : la garantie est indiquée sur le devis.',
    'Le coût et le délai sont confirmés par écrit avant le début des travaux.',
  ],
  ctaTitle: 'Parlez à un ingénieur',
  ctaText: 'Envoyez les photos des plaques et les relevés : nous vous répondrons avec les travaux nécessaires et la prochaine étape.',
  call: 'Appelez le +254 768 860 665',
  contact: 'Envoyer les informations',
  related: [
    ['/services/generator-synchronisation', 'Couplage de groupes électrogènes (en anglais)'],
    ['/generator-oracle', 'Generator Oracle : codes de défaut et manuel d\'atelier (en anglais)'],
    ['/africa/mining', 'Énergie pour les sites miniers (en anglais)'],
    ['/east-africa', 'Afrique de l\'Est (en anglais)'],
  ],
  otherLang: 'English version',
};

export const COPY: Record<Lang, Copy> = { en: EN, fr: FR };
