import { THREE_LINES } from "../public/game-info.js";

const SIZE = 10;
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const FOUR_COLUMNS = 7;
const FOUR_ROWS = 6;

export function opponent(seat) {
  return seat === "X" ? "O" : "X";
}

export function newBoard(game) {
  if (game === "dames") {
    return Array.from({ length: SIZE * SIZE }, (_, index) => {
      const row = Math.floor(index / SIZE);
      if ((row + index % SIZE) % 2 === 0) return "";
      return row < 4 ? "O" : row > 5 ? "X" : "";
    });
  }
  return Array(game === "puissance-4" ? FOUR_COLUMNS * FOUR_ROWS : 9).fill("");
}

function lineOfFour(board, index) {
  const row = Math.floor(index / FOUR_COLUMNS);
  const column = index % FOUR_COLUMNS;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [index];
    for (const sign of [-1, 1]) {
      let r = row + sign * dr;
      let c = column + sign * dc;
      while (r >= 0 && r < FOUR_ROWS && c >= 0 && c < FOUR_COLUMNS) {
        const next = r * FOUR_COLUMNS + c;
        if (board[next] !== board[index]) break;
        if (sign < 0) line.unshift(next);
        else line.push(next);
        r += sign * dr;
        c += sign * dc;
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

function connected(from, to) {
  return THREE_LINES.some((line) => {
    const first = line.indexOf(from);
    const second = line.indexOf(to);
    return first >= 0 && second >= 0 && Math.abs(first - second) === 1;
  });
}

export function placingCaps(board) {
  return board.filter(Boolean).length < 6;
}

export function boardMoves(state) {
  const { board, game, turn } = state;
  if (game === "dames") return draughtMoves(state);
  if (game === "puissance-4") {
    const moves = [];
    for (let column = 0; column < FOUR_COLUMNS; column++) {
      for (let to = column + FOUR_COLUMNS * (FOUR_ROWS - 1); to >= 0; to -= FOUR_COLUMNS) {
        if (board[to]) continue;
        moves.push({ to, column });
        break;
      }
    }
    return moves;
  }
  if (game === "bouchons" && !placingCaps(board)) {
    const moves = [];
    board.forEach((piece, from) => {
      if (piece !== turn) return;
      board.forEach((occupant, to) => {
        if (!occupant && connected(from, to)) moves.push({ from, to });
      });
    });
    return moves;
  }
  return board.flatMap((piece, to) => piece ? [] : [{ to }]);
}

export function playBoard(state, message) {
  if (message.type !== "move") return false;
  // Les anciens clients du morpion envoyaient aussi l'index sous forme de chaîne.
  const legacyIndex = state.game === "morpion" && typeof message.index === "string" && /^\d+$/.test(message.index);
  const to = legacyIndex ? Number(message.index) : message.index;
  const move = boardMoves(state).find((legal) => legal.to === to && legal.from === message.from);
  if (!move) return false;
  if (state.game === "dames") {
    playDraughts(state, move);
    return true;
  }

  const { board, turn, game } = state;
  if (move.from !== undefined) board[move.from] = "";
  board[move.to] = turn;
  state.line = game === "puissance-4"
    ? lineOfFour(board, move.to)
    : THREE_LINES.find((line) => line.every((index) => board[index] === turn)) ?? null;
  if (state.line) state.winner = turn;
  else if (board.every(Boolean)) state.winner = "draw";
  else {
    state.turn = opponent(turn);
    if (game === "bouchons" && !placingCaps(board)) {
      if (repeatedPosition(state) || boardMoves(state).length === 0) state.winner = "draw";
    }
  }
  return true;
}

function repeatedPosition(state) {
  const key = state.turn + state.board.map((piece) => piece || "-").join("");
  const positions = state.positions ??= {};
  positions[key] = (positions[key] ?? 0) + 1;
  return positions[key] >= 3;
}

function step(index, dr, dc) {
  const row = Math.floor(index / SIZE) + dr;
  const column = index % SIZE + dc;
  return row >= 0 && row < SIZE && column >= 0 && column < SIZE ? row * SIZE + column : -1;
}

function jumps(board, from, taken) {
  const piece = board[from];
  const king = piece === piece.toLowerCase();
  const moves = [];
  for (const [dr, dc] of DIAGONALS) {
    let over = step(from, dr, dc);
    while (king && over >= 0 && !board[over]) over = step(over, dr, dc);
    if (over < 0 || !board[over] || board[over].toUpperCase() === piece.toUpperCase() || taken.includes(over)) continue;
    for (let to = step(over, dr, dc); to >= 0 && !board[to]; to = step(to, dr, dc)) {
      moves.push({ from, to, capture: over });
      if (!king) break;
    }
  }
  return moves;
}

function captureMoves(board, from, taken) {
  return jumps(board, from, taken).map((move) => {
    const piece = board[from];
    board[from] = "";
    board[move.to] = piece;
    const continuations = captureMoves(board, move.to, [...taken, move.capture]);
    board[move.to] = "";
    board[from] = piece;
    const count = 1 + Math.max(0, ...continuations.map((next) => next.count));
    return { ...move, count };
  });
}

function draughtMoves({ board, turn, chain }) {
  const pieces = chain
    ? [chain.from]
    : board.flatMap((piece, index) => piece.toUpperCase() === turn ? [index] : []);
  const captures = pieces.flatMap((from) => captureMoves(board, from, chain?.taken ?? []));
  if (captures.length) {
    const maximum = Math.max(...captures.map((move) => move.count));
    return captures.filter((move) => move.count === maximum);
  }
  if (chain) return [];

  const moves = [];
  for (const from of pieces) {
    const king = board[from] === turn.toLowerCase();
    for (const [dr, dc] of DIAGONALS) {
      if (!king && dr !== (turn === "X" ? -1 : 1)) continue;
      for (let to = step(from, dr, dc); to >= 0 && !board[to]; to = step(to, dr, dc)) {
        moves.push({ from, to });
        if (!king) break;
      }
    }
  }
  return moves;
}

function playDraughts(state, move) {
  const { board, turn } = state;
  const piece = board[move.from];
  const captured = move.capture !== undefined;
  board[move.from] = "";
  board[move.to] = piece;
  if (captured) {
    const taken = [...(state.chain?.taken ?? []), move.capture];
    if (move.count > 1) {
      state.chain = { from: move.to, taken };
      return;
    }
    for (const index of taken) board[index] = "";
    state.chain = null;
  }
  if (Math.floor(move.to / SIZE) === (turn === "X" ? 0 : SIZE - 1)) {
    board[move.to] = turn.toLowerCase();
  }
  state.turn = opponent(turn);
  if (draughtMoves(state).length === 0) {
    state.winner = turn;
    return;
  }

  const quietKingMove = !captured && piece === turn.toLowerCase();
  state.quietMoves = quietKingMove ? (state.quietMoves ?? 0) + 1 : 0;
  if (!quietKingMove) state.positions = {};
  const limit = endgameLimit(board);
  if (state.endgame) state.endgame.left--;
  if (limit && (!state.endgame || state.endgame.left > limit)) state.endgame = { left: limit };
  if (state.quietMoves >= 50 || state.endgame?.left === 0 || repeatedPosition(state)) state.winner = "draw";
}

function endgameLimit(board) {
  const pieces = board.filter(Boolean);
  if (pieces.length > 4) return 0;
  for (const seat of ["X", "O"]) {
    const lone = pieces.filter((piece) => piece.toUpperCase() === seat);
    const other = opponent(seat);
    if (lone.length === 1 && lone[0] === seat.toLowerCase() && pieces.includes(other.toLowerCase())) {
      return pieces.length === 4 ? 32 : 10;
    }
  }
  return 0;
}
