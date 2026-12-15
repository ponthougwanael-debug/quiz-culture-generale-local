// Données des thèmes et des quiz préconçus.
// Ajoutez ou modifiez des questions ici : chaque question a un énoncé (q),
// des choix (options), la bonne réponse (answer, identique à l’un des choix)
// une explication (fact) et, en option, le sujet à chercher sur Wikipédia (wiki).
const THEME_INFO = [
  {
    name: "Histoire",
    icon: "🏺",
    count: "Voyagez dans le temps",
    color: "#e8e6ff",
  },
  {
    name: "Sciences",
    icon: "🔭",
    count: "Explorez les découvertes",
    color: "#ffe0d2",
  },
  {
    name: "Géographie",
    icon: "🌍",
    count: "Partez à la découverte",
    color: "#dff0c3",
  },
  {
    name: "Arts & culture",
    icon: "🎨",
    count: "Cultivez votre curiosité",
    color: "#cfe9f6",
  },
  {
    name: "Sport",
    icon: "🏆",
    count: "Testez votre esprit sportif",
    color: "#fae8b0",
  },
];
const QUIZZES = [
  {
    id: "history",
    title: "Petite histoire du monde",
    theme: "Histoire",
    questions: [
      {
        q: "Quelle civilisation a construit le Machu Picchu ?",
        options: ["Les Aztèques", "Les Incas", "Les Mayas", "Les Olmèques"],
        answer: "Les Incas",
        fact: "Le Machu Picchu fut construit par les Incas au XVe siècle.",
        wiki: "Machu Picchu",
      },
      {
        q: "En quelle année a débuté la Révolution française ?",
        options: ["1776", "1789", "1799", "1815"],
        answer: "1789",
        fact: "La prise de la Bastille, le 14 juillet 1789, marque le début de la Révolution.",
        wiki: "Révolution française",
      },
      {
        q: "Qui fut le premier empereur romain ?",
        options: ["Jules César", "Néron", "Auguste", "Trajan"],
        answer: "Auguste",
        fact: "Auguste, né Octave, est devenu le premier empereur romain en 27 av. J.-C.",
        wiki: "Auguste",
      },
      {
        q: "Quel navire a coulé lors de son voyage inaugural en 1912 ?",
        options: ["Lusitania", "Britannic", "Titanic", "Olympic"],
        answer: "Titanic",
        fact: "Le Titanic a heurté un iceberg dans l’Atlantique Nord, le 14 avril 1912.",
        wiki: "Titanic",
      },
    ],
  },
  {
    id: "science",
    title: "Sciences étonnantes",
    theme: "Sciences",
    questions: [
      {
        q: "Quelle planète est surnommée la planète rouge ?",
        options: ["Vénus", "Mars", "Jupiter", "Mercure"],
        answer: "Mars",
        fact: "La poussière riche en oxyde de fer donne à Mars sa couleur rougeâtre.",
        wiki: "Mars (planète)",
      },
      {
        q: "Quel est le plus grand organe du corps humain ?",
        options: ["Le foie", "Le cerveau", "La peau", "Les poumons"],
        answer: "La peau",
        fact: "La peau couvre environ 2 m² et protège tout notre corps.",
        wiki: "Peau",
      },
      {
        q: "Quel gaz les plantes absorbent-elles principalement ?",
        options: ["Oxygène", "Azote", "Dioxyde de carbone", "Hélium"],
        answer: "Dioxyde de carbone",
        fact: "Les plantes utilisent le CO₂ dans la photosynthèse.",
        wiki: "Photosynthèse",
      },
      {
        q: "Combien de cœurs possède une pieuvre ?",
        options: ["Un", "Deux", "Trois", "Quatre"],
        answer: "Trois",
        fact: "Deux cœurs pompent le sang vers les branchies et le troisième vers le reste du corps.",
        wiki: "Pieuvre",
      },
    ],
  },
  {
    id: "geography",
    title: "La planète en questions",
    theme: "Géographie",
    questions: [
      {
        q: "Quelle est la capitale du Canada ?",
        options: ["Toronto", "Montréal", "Ottawa", "Vancouver"],
        answer: "Ottawa",
        fact: "Ottawa est devenue la capitale du Canada en 1857.",
        wiki: "Ottawa",
      },
      {
        q: "Quel est le plus long fleuve du monde ?",
        options: ["Le Nil", "L’Amazone", "Le Yangtsé", "Le Mississippi"],
        answer: "Le Nil",
        fact: "Le Nil est généralement considéré comme le plus long fleuve, avec environ 6 650 km.",
        wiki: "Nil",
      },
      {
        q: "Dans quel pays se trouve la ville de Kyoto ?",
        options: ["Chine", "Corée du Sud", "Japon", "Thaïlande"],
        answer: "Japon",
        fact: "Kyoto fut la capitale du Japon pendant plus de mille ans.",
        wiki: "Kyoto",
      },
      {
        q: "Quel est le plus petit pays du monde ?",
        options: ["Monaco", "Nauru", "Saint-Marin", "Le Vatican"],
        answer: "Le Vatican",
        fact: "La Cité du Vatican couvre environ 0,49 km².",
        wiki: "Vatican",
      },
    ],
  },
  {
    id: "culture",
    title: "Arts, images et idées",
    theme: "Arts & culture",
    questions: [
      {
        q: "Qui a peint La Nuit étoilée ?",
        options: [
          "Claude Monet",
          "Vincent van Gogh",
          "Pablo Picasso",
          "Salvador Dalí",
        ],
        answer: "Vincent van Gogh",
        fact: "Van Gogh a peint La Nuit étoilée en 1889, depuis sa chambre à Saint-Rémy-de-Provence.",
        wiki: "La Nuit étoilée",
      },
      {
        q: "Quel instrument compte traditionnellement 88 touches ?",
        options: ["L’orgue", "Le clavecin", "Le piano", "L’accordéon"],
        answer: "Le piano",
        fact: "Un piano moderne standard possède 88 touches : 52 blanches et 36 noires.",
        wiki: "Piano",
      },
      {
        q: "Quel est le nom du célèbre détective créé par Conan Doyle ?",
        options: [
          "Hercule Poirot",
          "Sherlock Holmes",
          "Arsène Lupin",
          "Philip Marlowe",
        ],
        answer: "Sherlock Holmes",
        fact: "Sherlock Holmes fait sa première apparition en 1887 dans Une étude en rouge.",
        wiki: "Sherlock Holmes",
      },
      {
        q: "Quel musée abrite la Joconde ?",
        options: [
          "Le Prado",
          "Le British Museum",
          "Le Louvre",
          "Le musée d’Orsay",
        ],
        answer: "Le Louvre",
        fact: "La Joconde est exposée au musée du Louvre, à Paris.",
        wiki: "La Joconde",
      },
    ],
  },
  {
    id: "sport",
    title: "À fond le sport !",
    theme: "Sport",
    questions: [
      {
        q: "Combien de joueurs une équipe de football aligne-t-elle sur le terrain ?",
        options: ["9", "10", "11", "12"],
        answer: "11",
        fact: "Chaque équipe peut aligner onze joueurs sur le terrain, gardien compris.",
        wiki: "Football",
      },
      {
        q: "Tous les combien d’années ont lieu les Jeux olympiques d’été ?",
        options: ["Deux ans", "Trois ans", "Quatre ans", "Cinq ans"],
        answer: "Quatre ans",
        fact: "Les Jeux d’été et d’hiver alternent, chacun revenant tous les quatre ans.",
        wiki: "Jeux olympiques d'été",
      },
      {
        q: "Dans quel sport utilise-t-on un volant ?",
        options: [
          "Le squash",
          "Le badminton",
          "Le tennis de table",
          "Le pickleball",
        ],
        answer: "Le badminton",
        fact: "Le volant, ou shuttlecock, est projeté à grande vitesse au badminton.",
        wiki: "Badminton",
      },
      {
        q: "Quelle est la distance officielle d’un marathon ?",
        options: ["40 km", "41,5 km", "42,195 km", "45 km"],
        answer: "42,195 km",
        fact: "La distance officielle a été fixée à 42,195 km lors des Jeux olympiques de Londres en 1908.",
        wiki: "Marathon",
      },
    ],
  },
];
