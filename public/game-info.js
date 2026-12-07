export const GAMES = {
  morpion: {
    title: "Morpion",
    icon: "×○",
    description: "Aligne trois X ou trois O sur une grille de 3 × 3.",
    rules: "Pose un signe à tour de rôle. La première ligne de trois, horizontale, verticale ou diagonale, gagne.",
    marks: ["X", "O"],
  },
  "puissance-4": {
    title: "Puissance 4",
    icon: "●●●",
    description: "Fais tomber tes jetons et aligne-en quatre.",
    rules: "Choisis une colonne. Ton jeton tombe dans la première case libre en partant du bas. Aligne quatre jetons dans n’importe quelle direction pour gagner.",
    marks: ["●", "●"],
  },
  dames: {
    title: "Dames",
    icon: "◉",
    description: "Prends les pièces adverses sur un damier de 10 × 10.",
    rules: "Les pions avancent en diagonale et capturent dans les deux sens. La prise du plus grand nombre de pièces est obligatoire. Un pion qui termine sur la dernière rangée devient une dame et peut parcourir plusieurs cases en diagonale. Gagne en prenant ou en bloquant toutes les pièces adverses.",
    marks: ["⚪", "⚫"],
  },
  ludo: {
    title: "Ludo",
    icon: "⚄",
    description: "Fais la course avec tes quatre pions et un dé.",
    rules: "Fais un 6 pour sortir un pion de la base et pour rejouer. Atterris sur un pion adverse pour le renvoyer à sa base. Les étoiles protègent les pions. Tu ne peux pas empiler tes pions. Il faut le nombre exact au dé pour atteindre l’arrivée. Rentre tes quatre pions pour gagner.",
    marks: ["●", "●"],
  },
  memory: {
    title: "Memory Duel",
    icon: "▰▱",
    description: "Retourne les cartes et trouve plus de paires que ton ami.",
    rules: "Retourne deux cartes. Si elles sont identiques, garde la paire et rejoue. Sinon, les cartes se referment et ton adversaire prend la main.",
    marks: ["●", "●"],
  },
  "quiz-eclair": {
    title: "Quiz éclair",
    icon: "ϟ",
    description: "Réponds à huit questions, douze secondes par question.",
    rules: "Répondez en même temps. Chaque bonne réponse vaut un point. Si les scores sont égaux, le temps cumulé des bonnes réponses vous départage.",
    marks: ["●", "●"],
  },
  "culture-generale": {
    title: "Culture générale",
    icon: "?",
    description: "Dix questions de géographie, sciences, sport et arts.",
    rules: "Chacun choisit une réponse parmi quatre, à son rythme. Chaque bonne réponse vaut un point. Le meilleur score après dix questions gagne.",
    marks: ["●", "●"],
  },
  "dates-histoire": {
    title: "Dates historiques",
    icon: "◷",
    description: "Retrouve l’année exacte parmi quatre dates proches.",
    rules: "Choisis l’année exacte de chaque événement. Les autres années proposées sont proches. Chaque bonne réponse vaut un point.",
    marks: ["●", "●"],
  },
  bouchons: {
    title: "Jeu des bouchons",
    icon: "⊞",
    description: "Pose puis déplace tes trois bouchons pour les aligner.",
    rules: "Chaque joueur pose ses trois bouchons à tour de rôle, un par un. Une fois les six posés, déplace un seul de tes bouchons d’un cran vers une intersection vide reliée par un trait. Aligne trois bouchons sur une ligne complète, horizontale, verticale ou diagonale, pour gagner.",
    marks: ["●", "●"],
  },
};

export const THREE_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const QUIZZES = {
  "quiz-eclair": { length: 8, time: 12000 },
  "culture-generale": { length: 10 },
  "dates-histoire": { length: 10 },
};

export function gameId(value) {
  return Object.hasOwn(GAMES, value) ? value : "morpion";
}

// Positions de la piste, en partant de l'entrée rouge et en tournant dans le sens horaire.
export const LUDO_TRACK = [
  [6,1], [6,2], [6,3], [6,4], [6,5], [5,6], [4,6], [3,6], [2,6], [1,6], [0,6], [0,7], [0,8],
  [1,8], [2,8], [3,8], [4,8], [5,8], [6,9], [6,10], [6,11], [6,12], [6,13], [6,14], [7,14], [8,14],
  [8,13], [8,12], [8,11], [8,10], [8,9], [9,8], [10,8], [11,8], [12,8], [13,8], [14,8], [14,7], [14,6],
  [13,6], [12,6], [11,6], [10,6], [9,6], [8,5], [8,4], [8,3], [8,2], [8,1], [8,0], [7,0], [6,0],
];
export const LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
export const LUDO_FINISH = 56;

export function ludoTrackIndex(seat, progress) {
  return (progress + (seat === "X" ? 0 : 26)) % LUDO_TRACK.length;
}

export function ludoSquare(seat, progress, pawn) {
  if (progress < 0) {
    const row = 1 + 2 * Math.floor(pawn / 2);
    const column = 1 + 2 * (pawn % 2);
    return seat === "X" ? [row, column] : [14 - row, 14 - column];
  }
  if (progress < 51) return LUDO_TRACK[ludoTrackIndex(seat, progress)];
  return [7, seat === "X" ? progress - 50 : 64 - progress];
}
