import { LUDO_TRACK, LUDO_SAFE, LUDO_FINISH, QUIZZES, ludoSquare } from "./game-info.js";

const FRUIT = {
  "🍋": "Citron", "🍇": "Raisin", "🥝": "Kiwi", "🍓": "Fraise", "🍒": "Cerises",
  "🍉": "Pastèque", "🍍": "Ananas", "🍊": "Orange", "🥥": "Noix de coco", "🍑": "Pêche",
};
const DICE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, onclick) {
  const node = element("button", className, text);
  node.type = "button";
  if (onclick) node.onclick = onclick;
  return node;
}

export function makeGameView(root, send) {
  let game;
  let version;
  let selected;
  let cells;
  let timer;
  let ludoPieces;
  let die;
  let roll;
  let columns;

  function setup(state) {
    game = state.game;
    root.className = `board board-${game}`;
    root.replaceChildren();
    if (game === "ludo") {
      setupLudo();
    } else if (!Object.hasOwn(QUIZZES, game)) {
      if (game === "puissance-4") {
        const controls = element("div", "column-controls");
        columns = Array.from({ length: 7 }, (_, index) => {
          const cell = button("column-btn", "↓");
          cell.setAttribute("aria-label", `Jouer dans la colonne ${index + 1}`);
          controls.append(cell);
          return cell;
        });
        root.append(controls);
      }
      const grid = element("div", "cell-grid");
      cells = state.view.board.map(() => {
        const cell = button("cell");
        grid.append(cell);
        return cell;
      });
      root.append(grid);
    }
  }

  function render(state, ready, myTurn) {
    clearInterval(timer);
    if (game !== state.game) setup(state);
    if (version !== state.revision) selected = state.view.chain?.from;
    version = state.revision;
    if (Object.hasOwn(QUIZZES, game)) renderQuiz(state, ready);
    else if (game === "ludo") renderLudo(state, myTurn);
    else renderGrid(state, myTurn);
  }

  function renderGrid(state, myTurn) {
    const { view, line } = state;
    const checkers = game === "dames";
    const four = game === "puissance-4";
    const memory = game === "memory";
    const tokens = game === "bouchons" || four || checkers;
    if (four) {
      columns.forEach((column, index) => {
        const target = view.moves.find((move) => move.column === index)?.to;
        column.disabled = !myTurn || target === undefined;
        column.onclick = () => send({ type: "move", index: target });
      });
    }
    view.board.forEach((piece, index) => {
      const cell = cells[index];
      const seat = memory ? view.owners[index] : piece.toUpperCase();
      const king = checkers && piece && piece === piece.toLowerCase();
      const light = checkers && (Math.floor(index / 10) + index % 10) % 2 === 0;
      const source = myTurn && view.moves?.some((move) => move.from === index);
      const move = myTurn && view.moves?.find((move) => four
        ? move.column === index % 7
        : move.to === index && move.from === selected);
      const flip = memory && myTurn && !view.waiting && !piece;
      const playable = Boolean(source || (!piece && move) || flip);
      cell.className = "cell";
      cell.textContent = tokens ? "" : memory ? piece || "?" : piece;
      if (seat) cell.classList.add(seat);
      if (king) cell.classList.add("king");
      if (light) cell.classList.add("light-square");
      if (piece || (checkers && !light)) cell.classList.add(piece ? "occupied" : "dark-square");
      if (source) cell.classList.add("source");
      if (selected === index) cell.classList.add("selected");
      if (move && !piece && !four && tokens) cell.classList.add("destination");
      if (view.chain?.taken.includes(index)) cell.classList.add("captured");
      if (line?.includes(index)) cell.classList.add("win");
      cell.disabled = !playable;
      cell.setAttribute("aria-label", memory
        ? `Carte ${index + 1}, ${piece ? FRUIT[piece] : "face cachée"}${seat ? ", paire trouvée" : ""}`
        : `${four ? "Colonne " + (index % 7 + 1) + ", ligne " + (Math.floor(index / 7) + 1) : "Case " + (index + 1)}${piece ? ", " + pieceName(game, seat, king) : ", vide"}`);
      if (source) cell.setAttribute("aria-pressed", String(selected === index));
      else cell.removeAttribute("aria-pressed");
      cell.onclick = () => {
        if (source) {
          selected = selected === index && !view.chain ? undefined : index;
          renderGrid(state, myTurn);
        } else if (move || flip) {
          send({ type: "move", index: move ? move.to : index, from: move?.from });
        }
      };
    });
  }

  function setupLudo() {
    const controls = element("div", "dice-controls");
    die = element("p", "die", "—");
    roll = button("btn primary", "Lancer le dé", () => send({ type: "roll" }));
    controls.append(die, roll);
    const grid = element("div", "ludo-grid");
    const safe = new Set(LUDO_SAFE.map((index) => LUDO_TRACK[index].join(",")));
    const track = new Set(LUDO_TRACK.map((square) => square.join(",")));
    for (let row = 0; row < 15; row++) {
      for (let column = 0; column < 15; column++) {
        const square = element("span", "ludo-square");
        const key = `${row},${column}`;
        placeLudo(square, row, column);
        if (track.has(key)) square.classList.add("track");
        if (safe.has(key)) {
          square.classList.add("safe");
          square.textContent = "★";
        }
        if ((row < 6 && column < 6) || (row === 7 && column > 0 && column < 7)) square.classList.add("zone-x");
        if ((row > 8 && column > 8) || (row === 7 && column > 7 && column < 14)) square.classList.add("zone-o");
        if ((row > 8 && column < 6) || (row < 6 && column > 8)) square.classList.add("zone-neutral");
        if (row === 7 && column === 7) square.classList.add("goal");
        square.setAttribute("aria-hidden", "true");
        grid.append(square);
      }
    }
    ludoPieces = {};
    for (const seat of ["X", "O"]) {
      ludoPieces[seat] = Array.from({ length: 4 }, (_, index) => {
        const pawn = button(`ludo-pawn ${seat}`, String(index + 1), () => send({ type: "move", index }));
        grid.append(pawn);
        return pawn;
      });
    }
    root.append(controls, grid);
  }

  function renderLudo(state, myTurn) {
    const { view, you, players } = state;
    die.replaceChildren();
    if (view.die === null) {
      die.textContent = "Dé prêt";
    } else {
      const face = element("span", "dice-face", DICE[view.die - 1]);
      face.setAttribute("aria-hidden", "true");
      die.append(face, document.createTextNode(`${players[view.roller].name} a fait ${view.die}`));
    }
    roll.disabled = !myTurn || view.pending;
    roll.textContent = view.pending ? "Choisis un pion" : "Lancer le dé";
    for (const seat of ["X", "O"]) {
      const rival = seat === "X" ? "O" : "X";
      const otherSquares = view.pawns[rival].flatMap((progress, index) => progress >= 0 && progress < LUDO_FINISH
        ? [ludoSquare(rival, progress, index).join(",")] : []);
      ludoPieces[seat].forEach((pawn, index) => {
        const progress = view.pawns[seat][index];
        const square = ludoSquare(seat, progress, index);
        placeLudo(pawn, ...square);
        pawn.classList.toggle("sharing", otherSquares.includes(square.join(",")));
        pawn.hidden = progress === LUDO_FINISH;
        pawn.disabled = !myTurn || you !== seat || !view.movable.includes(index);
        pawn.setAttribute("aria-label", `Pion ${seat === "X" ? "rouge" : "bleu"} ${index + 1}${progress < 0 ? ", à la base" : ""}`);
      });
    }
  }

  function renderQuiz(state, ready) {
    root.replaceChildren();
    if (!ready) return;
    const { view, you, choice, players, winner } = state;
    const question = view.question;
    const top = element("div", "quiz-top");
    top.append(element("span", "quiz-counter", `Question ${view.index + 1} / ${view.total}`), element("span", "quiz-category", question.category));
    root.append(top);

    const timed = view.timeLeft !== null;
    let remaining = view.timeLeft;
    let clock;
    let meter;
    if (timed) {
      clock = element("span", "clock");
      meter = element("progress", "timer");
      meter.setAttribute("aria-label", "Temps restant");
      meter.max = view.duration;
      const timerRow = element("div", "timer-row");
      timerRow.append(meter, clock);
      root.append(timerRow);
    }
    root.append(element("h2", "quiz-question", question.prompt));
    const options = element("div", "quiz-options");
    const canAnswer = you !== "spectator" && !view.result && !view.answered.includes(you);
    const answers = question.options.map((text, index) => {
      const option = button("answer", String(text), () => {
        if (!timed || remaining > 0) send({ type: "answer", index, question: view.index });
      });
      option.disabled = !canAnswer;
      if (choice === index) option.classList.add("chosen");
      if (view.result?.correct === text) option.classList.add("correct");
      options.append(option);
      return option;
    });
    root.append(options);

    if (timed) {
      const received = performance.now();
      function update() {
        remaining = Math.max(0, view.timeLeft - (performance.now() - received));
        meter.value = remaining;
        clock.textContent = `${Math.ceil(remaining / 1000)} s`;
        if (remaining === 0) {
          for (const answer of answers) answer.disabled = true;
          clearInterval(timer);
        }
      }
      timer = setInterval(update, 100);
      update();
    }
    if (!view.result) return;
    const result = element("div", "quiz-result");
    const correct = element("p", "correct-answer", view.result.detail ?? `Bonne réponse · ${view.result.correct}`);
    result.append(correct);
    if (view.result.source) {
      const source = element("a", "source-link", "Source de la date ↗");
      source.href = view.result.source;
      source.target = "_blank";
      source.rel = "noopener";
      result.append(source);
    }
    const summary = element("div", "answer-summary");
    for (const seat of ["X", "O"]) {
      const answer = view.result.answers[seat];
      const text = answer ? question.options[answer.choice] : "Sans réponse";
      const line = element("div", "answer-player");
      line.append(element("strong", "", players[seat].name), element("span", "", text));
      summary.append(line);
    }
    result.append(summary);
    if (!winner && you !== "spectator") {
      const waiting = view.next.includes(you);
      const next = button("btn primary", waiting ? "En attente de ton ami…" : "Question suivante", () =>
        send({ type: "next", question: view.index }));
      next.disabled = waiting;
      result.append(next);
    }
    if (winner !== null && winner !== "draw" && view.times && view.points.X === view.points.O) {
      const name = players[winner].name;
      const seconds = (view.times[winner] / 1000).toLocaleString("fr-DZ", { maximumFractionDigits: 2 });
      result.append(element("p", "muted", `${name} gagne au temps avec ${seconds} s cumulées sur les bonnes réponses.`));
    }
    root.append(result);
  }

  return { render };
}

function placeLudo(node, row, column) {
  node.style.gridRow = row + 1;
  node.style.gridColumn = column + 1;
}

function pieceName(game, seat, king) {
  if (game === "morpion") return seat;
  if (game === "dames") {
    if (king) return seat === "X" ? "dame blanche" : "dame noire";
    return seat === "X" ? "pion blanc" : "pion noir";
  }
  if (game === "bouchons") return seat === "X" ? "bouchon rouge" : "bouchon bleu";
  return seat === "X" ? "jeton rouge" : "jeton jaune";
}
