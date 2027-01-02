import { projects, type Content, type Project } from "./content"

type Words = { title?: string; blurb: string; stack?: string[]; alt?: string; more?: string[] }

const words: Record<string, Words> = {
  "spotweld-aoi": {
    title: "Inspection de soudures par points",
    blurb:
      "Un poste photographie chaque soudure par résistance, la repère, la mesure et trie l’éprouvette en OK ou NOK. Chaque éprouvette garde un identifiant, ce qui permet de comparer son essai de traction au verdict. Un ensemble de réseaux de neurones juge, un modèle YOLO apprend des corrections de l’opérateur, et un modèle électrothermique, recoupé avec Elmer FEM, prédit le noyau que chaque réglage doit donner.",
    alt: "Trente secondes du film du projet. Le poste photographie une soudure, mesure son noyau, la juge NOK et lâche l’éprouvette dans le bac rouge.",
  },
  "brake-gear-motor": {
    title: "Moto-réducteur frein",
    blurb:
      "Un projet de bureau d’études. Il fallait choisir et dimensionner les quatre liaisons qui portent les deux arbres de sortie d’un moto-réducteur frein, puis rendre le rapport, les ajustements et tolérances, deux plans A3 et une maquette STEP. La maquette est écrite en script dans FreeCAD et rendue dans Blender. Un script revérifie chaque nombre du rapport avant chaque version.",
    stack: ["FreeCAD", "Blender", "LaTeX", "Tolérancement"],
    alt: "Rendu du moto-réducteur frein, avec le moteur électrique à gauche, le carter du réducteur et son arbre de sortie à droite.",
  },
  quadrant: {
    blurb:
      "L’étude d’un variateur 24 V qui entraîne et freine un moteur dans les deux sens, sur un banc avec volant d’inertie. Au freinage, deux tiers de l’énergie du volant reviennent au bus continu. La faible inductance du moteur a décidé de la commande. En bipolaire, l’ondulation serait de 7,3 A pour un moteur de 6 A, contre 1,8 A en unipolaire. Le schéma, la carte à quatre couches et la CAO sont terminés et vérifiés en simulation. Le banc n’est pas encore construit.",
    alt: "Rendu du banc d’essai sur fond bleu, avec le moteur, un accouplement rouge et le volant entre deux paliers, puis la carte et son dissipateur derrière.",
    more: [
      "La carte de près, avec six composants de puissance vissés au dissipateur, deux condensateurs bleus et les fils du moteur.",
      "Le volant en acier sur son arbre, entre les deux paliers en aluminium.",
    ],
  },
  "f1-monza": {
    title: "Un tour de Monza",
    blurb:
      "La Ferrari SF-23 et la Red Bull RB19 aux qualifications de Monza en 2023, simulées avec les méthodes du cours. On y trouve les systèmes linéaires directs et itératifs, Newton, et les schémas pour les EDO et les EDP. L’écoulement d’air du film vient d’une simulation OpenFOAM.",
    alt: "Un seul plan continu autour de la Ferrari SF-23 dans un studio sombre, avec des filets blancs qui montrent l’air autour de la voiture.",
  },
  "ict-defect-dashboard": {
    blurb:
      "Tableau de bord des défauts de test in-situ sur une ligne CMS. Il donne le taux de défaillance et la fiabilité par composant, une carte de contrôle SPC, des cartes de chaleur et un suivi des résolutions mis à jour en direct.",
    stack: ["TypeScript", "Next.js", "SPC", "Graphiques"],
    alt: "La page d’accueil du tableau de bord, avec la barre de navigation et les principaux indicateurs de défauts.",
  },
  "estate-monitoring": {
    title: "Supervision d’un parc de services",
    blurb:
      "Un parc de 300 services émet environ 20 événements par seconde. Une équipe lit peut-être dix messages par jour avant d’ignorer le canal, et tout le travail consiste à ramener le premier nombre au second. Le responsable de chaque service se déduit des groupes Linux de la machine.",
    stack: ["Java (JDK seul)", "systemd", "Prometheus", "Grafana", "Loki", "Protocole réseau PostgreSQL"],
    alt: "La vue Grafana sur un parc fictif, avec chaque service surveillé et son état actuel.",
  },
  "ctf-platform": {
    title: "Plateforme de compétition en sécurité",
    blurb:
      "Un événement capture the flag de bout en bout. La plateforme gère les scores, les phases, le suivi DNS de chaque joueur, un pare-feu contre les domaines d’IA et les dix épreuves qui tournent dessus.",
    stack: ["Rust", "Ratatui", "API HTTP", "iptables"],
    alt: "La vue de suivi du terminal d’administration pendant un événement, sur des données fictives, avec le fil des scores et des changements de phase.",
  },
  "practice-platforms": {
    title: "Plateformes d’exercices corrigés automatiquement",
    blurb:
      "Il y en a trois, pour Java, Rust et Git. Elles ont des banques d’exercices, des tests cachés, des dépôts isolés et une progression qui résiste à la synchronisation entre deux machines.",
    stack: ["Java", "Rust", "Python", "PostgreSQL", "Fonctions internes de Git"],
    alt: "La liste des thèmes de la plateforme d’exercices Java dans le terminal.",
  },
  lifeos: {
    title: "Un système d’exploitation personnel",
    blurb:
      "Journal, notes, suivi des habitudes et de la santé, rapports quotidiens. L’état est gardé sous forme de texte, pour que deux ordinateurs le fusionnent par union au lieu d’entrer en conflit.",
    stack: ["Python", "Texte comme base de données", "Syncthing"],
  },
  "calendar-organizer": {
    blurb:
      "Range un emploi du temps dans Google Agenda. L’outil attribue les couleurs, valide les données en donnant le numéro de ligne, calcule des statistiques et découpe le calendrier.",
    stack: ["Python", "API Google Agenda"],
    alt: "La validation d’un emploi du temps, sur des données fictives, où chaque problème est signalé avec son numéro de ligne.",
  },
  "cpp-dungeon": {
    blurb: "Un jeu de terminal en C++ qui enseigne onze notions du langage, une par salle, en français.",
    stack: ["C++", "Interface en terminal"],
    alt: "Quatorze secondes de jeu dans le terminal, à partir de la première salle du donjon.",
  },
  arthemis: {
    blurb:
      "Un survol de la Lune en retour libre, en deux dimensions. La trajectoire est la moitié facile. Le passage intéressant est celui où la Lune se place entre le vaisseau et la seule antenne qui peut l’entendre, et l’occultation y est décidée par la distance d’un point à une droite plutôt qu’à l’œil. Le modèle est comparé à la télémétrie AROW réelle et aux éphémérides JPL Horizons.",
    alt: "Dix jours de trajectoire en retour libre, de la Terre à la face cachée de la Lune et retour. La liaison se coupe quand la Lune passe devant l’antenne.",
  },
  "pendule-simple": {
    blurb:
      "Le pendule simple et l’oscillateur raide de Van der Pol, résolus par Euler explicite, RK4, Euler implicite et Störmer-Verlet, puis comparés sur l’ordre, la conservation de l’énergie et le coût en évaluations de F. La soutenance s’est faite sur une application en direct de six planches, du pendule sphérique en 3D jusqu’au chaos, le tout derrière un seul outil en ligne de commande.",
    alt: "Le début de la visite de l’application. Le pendule sphérique en 3D trace sa rosace, puis vient le pendule plan.",
  },
  "table-de-mixage": {
    blurb:
      "Une table de mixage pour le TP de traitement du signal. Chacune des cinq voies a les blocs du cours, activés pendant que quelqu’un parle. Il y a un limiteur, une coupure des cris, un débruitage par soustraction spectrale et un égaliseur FIR à trois bandes. Le tracé montre le signal avant et après, en temps ou en fréquence, et un téléphone Android peut servir de micro par le Wi-Fi. La version Windows se lance depuis une clé USB, sans rien installer.",
    alt: "La table de mixage, avec cinq voies et leurs blocs, et le tracé en direct de la voie choisie en dessous.",
  },
}

function translate(p: Project): Project {
  const w = words[p.id]
  if (!w || ((p.image || p.video) && !w.alt) || p.more?.length !== w.more?.length) throw new Error(`No French version of the project ${p.id}`)
  return {
    ...p,
    title: w.title ?? p.title,
    blurb: w.blurb,
    stack: w.stack ?? p.stack,
    image: p.image && { ...p.image, alt: w.alt! },
    video: p.video && { ...p.video, alt: w.alt! },
    more: p.more?.map((m, i) => ({ ...m, alt: w.more![i] })),
  }
}

export const fr: Content = {
  lang: "fr",
  path: "/fr",
  cv: "/cv.pdf",
  other: { path: "/", lang: "en", name: "English" },
  role: "Élève ingénieur en électromécanique",
  track: "Digitalisation industrielle",
  description:
    "Élève ingénieur en électromécanique à l’ENSAM Meknès. Je conçois des machines et j’écris les logiciels qui les font tourner. Je cherche un stage d’observation en juillet 2027.",
  degree: { category: "Diplôme d’ingénieur (en cours)", level: "3e année", name: "Génie électromécanique, option digitalisation industrielle" },

  nav: { work: "Machines", projects: "Nomenclature", about: "À propos", skills: "Compétences", contact: "Contact" },
  ui: {
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    source: "Code source",
    of: "de",
    path: "Parcours jusqu’ici, et la suite",
    downloadCv: "Télécharger mon CV",
    write: "M’écrire",
    invite: "Je parle volontiers de supervision, de systèmes ou de tout ce qui précède. Le mail est le moyen le plus rapide de me joindre.",
    email: "Mail",
    copyLabel: "Copier l’adresse mail",
    copy: "Copier",
    copied: "Copié",
    sendMail: "Envoyer un mail",
    carBy: "Modèle de la voiture par",
    simplified: "simplifié",
    coffee: "Offrez-moi un café",
    mute: "Couper",
    playSound: "Son",
  },

  stage: {
    label: "Cinq machines en 3D",
    intro: "Élève ingénieur en électromécanique, option digitalisation industrielle. Faites défiler la page pour tourner autour de cinq de mes projets.",
    titles: { car: "Un tour de Monza", station: "Poste d’inspection de soudures", gear: "Moto-réducteur frein", quadrant: "Quadrant", pendulum: "Pendule simple" },
    lines: [
      "Ferrari SF-23, avec l’écoulement d’air d’une simulation OpenFOAM.",
      "Il photographie une soudure par points, la mesure et trie l’éprouvette.",
      "Chaque pièce de la machine, sortie de sa place.",
      "Le berceau bascule et l’éprouvette part dans son bac.",
      "Deux arbres de sortie et leurs liaisons, conçus en binôme.",
      "Coupe dans le plan des arbres. Les pièces que nous avons ajoutées sont en rouge.",
      "Chaque arbre avec ses roulements, clavettes et entretoises, dans l’ordre de montage.",
      "Un variateur 24 V qui entraîne et freine un volant d’inertie. Conçu et simulé, pas encore construit.",
      "Le 24 V entre par un fusible et une diode. Deux condensateurs gardent la tension stable.",
      "Q1 relie le moteur au 24 V puis le coupe, 20 000 fois par seconde. U1 commande sa grille.",
      "Le courant traverse le moteur et fait tourner le volant.",
      "De retour sur la carte, le shunt mesure le courant. Q4 l’envoie à la masse.",
      "Au freinage, l’énergie revient. Au-dessus de 30,4 V, Q5 dissipe l’excédent dans une résistance.",
      "La boucle entière à mi-tension. Les couleurs donnent la tension moyenne.",
      "Une masse sur une rotule, calculée en direct. Attrapez-la et lancez-la.",
      "Vue de dessus, l’orbite tourne lentement sur elle-même et dessine une rosace.",
    ],
    formulas: {
      cp: { alt: "C p égale p moins p infini, sur un demi de rhô U au carré", note: "Pression sur la carrosserie, rouge où l’air s’arrête et bleu où il aspire." },
      nugget: { alt: "d supérieur ou égal à 4 fois la racine carrée de t", note: "Le plus petit noyau accepté par le poste pour une tôle d’épaisseur t, en millimètres." },
      key: { alt: "L supérieur à F sur h fois p adm", note: "Longueur de la clavette, fixée par la pression que le moyeu supporte." },
      ripple: { alt: "Delta I égale V sur 8 L f", note: "La plus grande ondulation du courant en MLI unipolaire, 1,8 A sur ce moteur." },
      pendulum: { alt: "r deux points égale g moins, r point au carré plus r scalaire g, sur L au carré, fois r", note: "La tension garde la masse sur une sphère." },
    },
    parts: {
      microscope: "Caméra",
      couronne_led: "Couronne LED",
      plateau_berceau_g: "Berceau",
      boitier_arduino: "Arduino",
      bac_nok_d: "Bac NOK",
      arbre_7: "Arbre pignon",
      arbre_12: "Arbre de sortie",
      roue_10: "Roue dentée",
      roue_4: "Roue à chaîne",
      boitier_arbre_7: "Boîtier",
      motor_re_40: "Moteur",
      flywheel: "Volant",
      fuse: "Fusible",
      diode: "Diode",
      capacitors: "Condensateurs",
      q1: "Q1",
      u1: "U1 driver de grille",
      shunt: "Shunt",
      q4: "Q4",
      q5: "Q5",
      resistor: "Vers la résistance de freinage",
      u4: "Comparateur",
      mass: "Attrapez et lancez",
    },
    film: "Voir le film",
    fallback: "Rendu du moto-réducteur frein",
    flag: "Drapeau du Maroc",
    machines: "Machines",
    view: "vue",
    start: "Début",
    loading: "Chargement du dessin",
  },

  about: {
    lead: "Je conçois des machines et j’écris les logiciels qui les font tourner.",
    paragraphs: [
      "J’étudie le génie électromécanique à l’ENSAM Meknès, option digitalisation industrielle. À l’automne 2026, j’ai dimensionné en binôme les arbres et les liaisons d’un moto-réducteur frein, et j’étais responsable du logiciel d’un poste qui inspecte des soudures par points.",
      "J’ai aussi vu les deux côtés en entreprise. Chez Lear, j’ai suivi une ligne d’assemblage électronique et développé avec un collègue un tableau de bord de ses défauts de test. Chez COD Partner, j’ai écrit l’outil qui surveille environ 300 services sur un parc Linux.",
      "À l’école, je dirige le pôle cybersécurité de Gadz’IT et je m’occupe des contacts et du sponsoring du Space Club. Je parle anglais, français, amazigh et arabe, et j’aspire à apprendre le chinois mandarin.",
    ],
    quiet: "Une grande partie de mon code est privée, parce qu’elle a été écrite pour une entreprise ou contient mes propres données. La nomenclature dit ce que fait chaque projet.",
    path: [
      { when: "2024", what: "ENSAM Meknès", detail: "Début de la formation d’ingénieur" },
      { when: "Été 2025", what: "Lear, Salé", detail: "Stage sur une ligne d’assemblage électronique" },
      { when: "Août à sept. 2026", what: "COD Partner", detail: "Stage en supervision de services" },
      { when: "Juillet 2027", what: "Votre entreprise", detail: "Stage d’observation en aéronautique, électronique automobile ou semi-conducteurs", next: true },
      { when: "2029", what: "Ingénieur", detail: "Diplôme d’ingénieur d’État" },
    ],
  },

  projects: projects.map(translate),

  skills: [
    { title: "Systèmes et langages", items: ["Java", "Rust", "Python", "C", "C++", "TypeScript"] },
    { title: "Exécution et infrastructure", items: ["Linux", "systemd", "Docker", "Prometheus", "Grafana", "Loki"] },
    { title: "Données", items: ["PostgreSQL", "SQLite", "Protocoles réseau", "Texte comme base de données"] },
    { title: "Web", items: ["Next.js", "React", "Tailwind", "Node"] },
    { title: "Industrie et ML", items: ["Systèmes AOI", "Vision industrielle", "SPC", "Classification de défauts"] },
    { title: "Outils", items: ["Git", "Bash", "Neovim", "LaTeX", "Obsidian"] },
  ],
}
