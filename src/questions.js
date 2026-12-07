const GENERAL = [
  ["Géographie", "Quelle est la capitale du Canada ?", "Ottawa", "Toronto", "Vancouver", "Montréal"],
  ["Géographie", "Quelle est la capitale de l’Australie ?", "Canberra", "Sydney", "Perth", "Melbourne"],
  ["Géographie", "Quel est le plus vaste océan du monde ?", "Pacifique", "Atlantique", "Indien", "Arctique"],
  ["Géographie", "Dans quel pays se trouve le Kilimandjaro ?", "Tanzanie", "Kenya", "Éthiopie", "Ouganda"],
  ["Géographie", "Quel est le plus grand pays d’Afrique par sa superficie ?", "Algérie", "R. D. du Congo", "Soudan", "Libye"],
  ["Géographie", "Quel fleuve traverse Le Caire ?", "Le Nil", "Le Niger", "Le Congo", "Le Zambèze"],
  ["Sciences", "Quel est le symbole chimique de l’or ?", "Au", "Ag", "Fe", "Cu"],
  ["Sciences", "Quelle planète est la plus proche du Soleil ?", "Mercure", "Vénus", "Mars", "La Terre"],
  ["Sciences", "Quel gaz constitue la plus grande part de l’air sec ?", "L’azote", "L’oxygène", "L’argon", "Le dioxyde de carbone"],
  ["Sciences", "Quel organe pompe le sang dans le corps ?", "Le cœur", "Le foie", "Le poumon", "Le rein"],
  ["Sciences", "Quel type de tissu relie les muscles aux os ?", "Les tendons", "Les ligaments", "Les nerfs", "Le cartilage"],
  ["Sciences", "Quel animal est un mammifère ?", "Le dauphin", "Le requin", "La raie", "Le thon"],
  ["Arts", "Qui a peint La Nuit étoilée de 1889 ?", "Vincent van Gogh", "Claude Monet", "Pablo Picasso", "Salvador Dalí"],
  ["Arts", "Qui a peint La Joconde ?", "Léonard de Vinci", "Michel-Ange", "Raphaël", "Rembrandt"],
  ["Arts", "Qui a écrit Le Petit Prince ?", "Antoine de Saint-Exupéry", "Jules Verne", "Victor Hugo", "Albert Camus"],
  ["Arts", "Quel instrument possède des touches, des cordes et des marteaux ?", "Le piano acoustique", "L’orgue", "La harpe", "L’accordéon"],
  ["Arts", "De quel pays le raï est-il originaire ?", "Algérie", "Égypte", "Liban", "Sénégal"],
  ["Arts", "Qui a écrit Les Misérables ?", "Victor Hugo", "Émile Zola", "Alexandre Dumas", "Gustave Flaubert"],
  ["Sports", "Sur quelle surface joue-t-on le tournoi de Roland-Garros ?", "Terre battue", "Gazon", "Dur", "Moquette"],
  ["Sports", "Combien y a-t-il d’anneaux sur le symbole olympique ?", "5", "4", "6", "7"],
  ["Sports", "Quel pays a remporté la Coupe du monde masculine de football en 2010 ?", "Espagne", "Pays-Bas", "Allemagne", "Brésil"],
  ["Sports", "Dans quel sport faut-il franchir une barre avec une perche ?", "Saut à la perche", "Saut en longueur", "Triple saut", "Lancer du javelot"],
  ["Sports", "Dans quel sport joue-t-on la Coupe Davis ?", "Tennis", "Basket-ball", "Rugby", "Golf"],
  ["Géographie", "Quelle chaîne de montagnes sépare traditionnellement l’Europe de l’Asie en Russie ?", "L’Oural", "Les Alpes", "Les Andes", "Les Pyrénées"],
];

const FLASH = [
  ["Calcul", "Quel est le double de 37 ?", "74", "64", "67", "84"],
  ["Calcul", "Combien font 9 × 7 ?", "63", "56", "54", "72"],
  ["Calcul", "Quel est le quart de 100 ?", "25", "20", "40", "50"],
  ["Calcul", "Combien font 120 − 45 ?", "75", "65", "85", "95"],
  ["Calcul", "Combien de minutes y a-t-il dans deux heures et demie ?", "150", "120", "130", "180"],
  ["Calcul", "Combien de grammes y a-t-il dans un demi-kilo ?", "500", "50", "250", "1 500"],
  ["Logique", "Quel nombre complète la suite 2, 4, 8, 16, … ?", "32", "20", "24", "30"],
  ["Logique", "Quel nombre complète la suite 3, 6, 9, 12, … ?", "15", "13", "14", "18"],
  ["Logique", "Si avant-hier était lundi, quel jour sommes-nous ?", "Mercredi", "Mardi", "Jeudi", "Dimanche"],
  ["Logique", "Quel nombre est impair ?", "17", "10", "32", "48"],
  ["Sciences", "Combien de côtés a un hexagone ?", "6", "5", "7", "8"],
  ["Sciences", "Dans quel état se trouve normalement la glace ?", "Solide", "Liquide", "Gazeux", "Plasma"],
  ["Sciences", "Quelle planète est surnommée la planète rouge ?", "Mars", "Saturne", "Vénus", "Neptune"],
  ["Géographie", "Sur quel continent se trouve le Pérou ?", "Amérique du Sud", "Europe", "Afrique", "Asie"],
  ["Saisons", "Quelle saison suit l’été ?", "L’automne", "Le printemps", "L’hiver", "L’été"],
  ["Sport", "Quel sport se joue avec un volant ?", "Badminton", "Tennis", "Volley-ball", "Squash"],
];

const ALGERIA = "https://www.mfa.gov.dz/fr/discover-algeria/history-of-algeria";
const HISTORY = [
  ["Algérie", "En quelle année l’Algérie a-t-elle proclamé son indépendance ?", 1962, [1958, 1960, 1964], "5 juillet 1962", ALGERIA],
  ["Algérie", "En quelle année la Révolution algérienne a-t-elle commencé ?", 1954, [1952, 1956, 1958], "1er novembre 1954", ALGERIA],
  ["Algérie", "En quelle année a eu lieu le congrès de la Soummam ?", 1956, [1954, 1957, 1960], "20 août 1956", ALGERIA],
  ["Algérie", "En quelle année le Gouvernement provisoire de la République algérienne (GPRA) a-t-il été créé ?", 1958, [1955, 1957, 1960], "19 septembre 1958", ALGERIA],
  ["Algérie", "En quelle année a eu lieu le retrait des forces françaises de Mers el-Kébir ?", 1968, [1964, 1966, 1971], "1er février 1968", ALGERIA],
  ["Histoire du monde", "En quelle année l’ONU a-t-elle été officiellement créée ?", 1945, [1943, 1946, 1948], "24 octobre 1945", "https://www.un.org/about-us/history-of-the-un"],
  ["Histoire du monde", "En quelle année le mur de Berlin est-il tombé ?", 1989, [1987, 1988, 1990], "9 novembre 1989", "https://www.berlin.de/en/history/8482274-8619314-opening-and-fall-of-the-berlin-wall.en.html"],
  ["Histoire du monde", "En quelle année a eu lieu la prise de la Bastille ?", 1789, [1787, 1788, 1792], "14 juillet 1789", "https://parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/prise-de-la-bastille-14-juillet-1789"],
  ["Histoire du monde", "En quelle année Nelson Mandela est-il sorti de prison ?", 1990, [1988, 1992, 1994], "11 février 1990", "https://www.nelsonmandela.org/faqs"],
  ["Conquête spatiale", "En quelle année Apollo 11 s’est-elle posée sur la Lune ?", 1969, [1967, 1968, 1972], "20 juillet 1969", "https://www.nasa.gov/mission/apollo-11/"],
  ["Conquête spatiale", "En quelle année le satellite Spoutnik 1 a-t-il été lancé ?", 1957, [1955, 1958, 1961], "4 octobre 1957", "https://www.nasa.gov/history/dawn-of-the-space-age/"],
  ["Histoire du sport", "En quelle année ont eu lieu les premiers Jeux olympiques modernes à Athènes ?", 1896, [1894, 1898, 1900], "Avril 1896", "https://stillmed.olympics.com/media/Documents/Olympic-Games/Factsheets/The-Games-of-the-Olympiad.pdf"],
];

export function randomBelow(bound) {
  const bytes = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % bound);
  do { crypto.getRandomValues(bytes); } while (bytes[0] >= limit);
  return bytes[0] % bound;
}

export function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const next = randomBelow(index + 1);
    [result[index], result[next]] = [result[next], result[index]];
  }
  return result;
}

export function questionsFor(game, length) {
  if (game === "dates-histoire") {
    return shuffled(HISTORY).slice(0, length).map(([category, prompt, correct, nearby, detail, source]) => ({
      category, prompt, correct, options: [correct, ...nearby].sort((a, b) => a - b), detail, source,
    }));
  }
  const bank = game === "quiz-eclair" ? FLASH : GENERAL;
  return shuffled(bank).slice(0, length).map(([category, prompt, correct, ...wrong]) => ({
    category, prompt, correct, options: shuffled([correct, ...wrong]),
  }));
}
