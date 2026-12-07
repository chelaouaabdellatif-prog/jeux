import { LUDO_FINISH, LUDO_SAFE, QUIZZES, ludoTrackIndex } from "../public/game-info.js";
import { boardMoves, newBoard, opponent, placingCaps, playBoard } from "./boards.js";
import { questionsFor, randomBelow, shuffled } from "./questions.js";

const MEMORY_SYMBOLS = ["🍋", "🍇", "🥝", "🍓", "🍒", "🍉", "🍍", "🍊", "🥥", "🍑"];

export function newRound(game, starter) {
  const round = { turn: starter, winner: null, line: null, rematch: [] };
  if (game === "memory") {
    return {
      ...round,
      memory: { deck: shuffled([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]), owners: Array(20).fill(""), up: [], hideAt: null },
    };
  }
  if (game === "ludo") {
    return { ...round, ludo: { pawns: { X: Array(4).fill(-1), O: Array(4).fill(-1) }, die: null, roller: null, pending: false } };
  }
  const config = QUIZZES[game];
  if (config) {
    return {
      ...round,
      quiz: {
        questions: questionsFor(game, config.length), index: 0, answers: {}, reveal: false, next: [],
        points: { X: 0, O: 0 }, times: { X: 0, O: 0 }, start: null, deadline: null,
      },
    };
  }
  return { ...round, board: newBoard(game), chain: null, positions: {}, quietMoves: 0, endgame: null };
}

export function playRound(state, seat, message, now) {
  if (state.winner || !state.players.X || !state.players.O) return false;
  if (state.quiz) return playQuiz(state, seat, message, now);
  if (state.turn !== seat) return false;
  if (state.memory) return playMemory(state, seat, message, now);
  if (state.ludo) return playLudo(state, seat, message);
  return playBoard(state, message);
}

export function nextDeadline(state) {
  return state.memory?.hideAt ?? state.quiz?.deadline ?? null;
}

export function advanceDeadline(state, now) {
  const due = nextDeadline(state);
  if (due === null || due > now) return false;
  if (state.memory) {
    state.memory.up = [];
    state.memory.hideAt = null;
    state.turn = opponent(state.turn);
  } else {
    finishQuestion(state);
  }
  return true;
}

export function startQuestion(state, now) {
  if (!state.quiz) return;
  const duration = QUIZZES[state.game].time;
  state.quiz.start = now;
  state.quiz.deadline = duration ? now + duration : null;
}

export function roundView(state, now) {
  const { turn, winner, players, game, memory, ludo, quiz } = state;
  const ready = Boolean(players.X && players.O);
  if (memory) {
    return {
      board: memory.deck.map((symbol, index) => memory.owners[index] || memory.up.includes(index) ? symbol : ""),
      owners: memory.owners,
      waiting: memory.hideAt !== null,
      points: pairPoints(memory),
    };
  }
  if (ludo) {
    return {
      ...ludo,
      movable: !winner && ludo.pending ? ludoMoves(ludo, turn).map((move) => move.pawn) : [],
      points: {
        X: ludo.pawns.X.filter((progress) => progress === LUDO_FINISH).length,
        O: ludo.pawns.O.filter((progress) => progress === LUDO_FINISH).length,
      },
    };
  }
  if (quiz) {
    const { category, prompt, options, correct, detail, source } = quiz.questions[quiz.index];
    return {
      question: ready ? { category, prompt, options } : null,
      index: quiz.index,
      total: quiz.questions.length,
      duration: QUIZZES[game].time ?? null,
      timeLeft: quiz.deadline === null ? null : Math.max(0, quiz.deadline - now),
      answered: Object.keys(quiz.answers),
      next: quiz.next,
      points: quiz.points,
      result: quiz.reveal ? { correct, answers: quiz.answers, detail, source } : null,
      ...(winner && QUIZZES[game].time ? { times: quiz.times } : {}),
    };
  }
  return {
    board: state.board,
    moves: ready && !winner ? boardMoves(state) : [],
    chain: state.chain,
    ...(game === "bouchons" ? { placing: placingCaps(state.board) } : {}),
  };
}

function pairPoints(memory) {
  return {
    X: memory.owners.filter((owner) => owner === "X").length / 2,
    O: memory.owners.filter((owner) => owner === "O").length / 2,
  };
}

function higherScore(values) {
  if (values.X === values.O) return "draw";
  return values.X > values.O ? "X" : "O";
}

function playMemory(state, seat, message, now) {
  const memory = state.memory;
  const index = message.index;
  if (message.type !== "move" || !Number.isInteger(index) || !memory.deck[index] ||
    memory.hideAt !== null || memory.owners[index] || memory.up.includes(index)) return false;
  memory.up.push(index);
  if (memory.up.length === 1) return true;
  const [first, second] = memory.up;
  if (memory.deck[first] === memory.deck[second]) {
    memory.owners[first] = seat;
    memory.owners[second] = seat;
    memory.up = [];
    if (memory.owners.every(Boolean)) state.winner = higherScore(pairPoints(memory));
  } else {
    memory.hideAt = now + 1200;
  }
  return true;
}

function ludoMoves(ludo, seat) {
  return ludo.pawns[seat].flatMap((position, pawn, pawns) => {
    if (position === LUDO_FINISH || (position < 0 && ludo.die !== 6)) return [];
    const to = position < 0 ? 0 : position + ludo.die;
    if (to > LUDO_FINISH || (to !== LUDO_FINISH && pawns.includes(to))) return [];
    return [{ pawn, to }];
  });
}

function playLudo(state, seat, message) {
  const ludo = state.ludo;
  if (message.type === "roll" && !ludo.pending) {
    ludo.die = randomBelow(6) + 1;
    ludo.roller = seat;
    ludo.pending = ludoMoves(ludo, seat).length > 0;
  } else if (message.type === "move" && ludo.pending) {
    const move = ludoMoves(ludo, seat).find(({ pawn }) => pawn === message.index);
    if (!move) return false;
    const { pawn, to } = move;
    ludo.pawns[seat][pawn] = to;
    const target = ludoTrackIndex(seat, to);
    if (to < 51 && !LUDO_SAFE.includes(target)) {
      const rival = opponent(seat);
      const captured = ludo.pawns[rival].findIndex((progress) => progress >= 0 && progress < 51 && ludoTrackIndex(rival, progress) === target);
      if (captured !== -1) ludo.pawns[rival][captured] = -1;
    }
    if (ludo.pawns[seat].every((progress) => progress === LUDO_FINISH)) state.winner = seat;
    ludo.pending = false;
  } else {
    return false;
  }
  if (!ludo.pending && !state.winner && ludo.die !== 6) state.turn = opponent(seat);
  return true;
}

function playQuiz(state, seat, message, now) {
  const quiz = state.quiz;
  if (message.question !== quiz.index || quiz.start === null) return false;
  if (message.type === "answer" && !quiz.reveal && !quiz.answers[seat]) {
    const choice = message.index;
    if (!Number.isInteger(choice) || choice < 0 || choice >= quiz.questions[quiz.index].options.length) return false;
    quiz.answers[seat] = { choice, elapsed: Math.max(0, now - quiz.start) };
    if (quiz.answers.X && quiz.answers.O) finishQuestion(state);
    return true;
  }
  if (message.type !== "next" || !quiz.reveal || quiz.next.includes(seat)) return false;
  quiz.next.push(seat);
  if (quiz.next.length === 2) {
    quiz.index++;
    quiz.answers = {};
    quiz.next = [];
    quiz.reveal = false;
    startQuestion(state, now);
  }
  return true;
}

function finishQuestion(state) {
  const quiz = state.quiz;
  const { options, correct } = quiz.questions[quiz.index];
  for (const seat of ["X", "O"]) {
    const answer = quiz.answers[seat];
    if (answer && options[answer.choice] === correct) {
      quiz.points[seat]++;
      quiz.times[seat] += answer.elapsed;
    }
  }
  quiz.deadline = null;
  quiz.reveal = true;
  if (quiz.index + 1 === quiz.questions.length) {
    state.winner = higherScore(quiz.points);
    if (state.winner === "draw" && QUIZZES[state.game].time) {
      state.winner = higherScore({ X: quiz.times.O, O: quiz.times.X });
    }
  }
}
