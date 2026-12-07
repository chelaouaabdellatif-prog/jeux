import { GAMES, QUIZZES, gameId } from "./game-info.js";
import { makeGameView } from "./game-view.js";

const $ = (id) => document.getElementById(id);
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const params = new URLSearchParams(location.search);
const room = (params.get("partie") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  },
};

function randomCode(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 1800);
}

function roomLink(code, game) {
  const url = new URL("/", location.origin);
  url.searchParams.set("partie", code);
  if (game && game !== "morpion") url.searchParams.set("jeu", game);
  return url;
}

function showHome() {
  $("home").hidden = false;
  $("name").value = store.get("xo-name") || "";
  const codes = new Map();
  let selected;
  function select(game) {
    selected = game;
    for (const [id, button] of codes) button.setAttribute("aria-pressed", String(id === selected));
    $("create").textContent = `Créer · ${GAMES[game].title}`;
  }

  for (const [code, game] of Object.entries(GAMES)) {
    const tile = document.createElement("button");
    tile.className = `game-tile tile-${code}`;
    tile.type = "button";
    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = game.icon;
    const title = document.createElement("strong");
    title.textContent = game.title;
    const description = document.createElement("span");
    description.className = "tile-description";
    description.textContent = game.description;
    tile.append(icon, title, description);
    tile.onclick = () => {
      select(code);
      if (matchMedia("(max-width: 600px)").matches) {
        const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
        $("lobby-title").scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
      }
    };
    codes.set(code, tile);
    $("catalog").append(tile);
  }
  select(gameId(params.get("jeu")));

  function saveName() {
    const name = $("name").value.trim().slice(0, 20);
    if (!name) {
      $("name").focus();
      toast("Entre ton prénom");
      return false;
    }
    store.set("xo-name", name);
    return true;
  }
  $("create").onclick = () => {
    if (saveName()) location.href = roomLink(randomCode(6), selected);
  };
  $("join-form").onsubmit = (event) => {
    event.preventDefault();
    const code = $("code").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 4) {
      $("code").focus();
      toast("Entre un code de 4 à 12 caractères");
      return;
    }
    if (saveName()) location.href = roomLink(code);
  };
}

function showRoom() {
  let pid = store.get("xo-pid");
  if (!pid) {
    pid = randomCode(16);
    store.set("xo-pid", pid);
  }
  let name = store.get("xo-name");
  if (!name) {
    name = (prompt("Ton prénom ?") || "").trim().slice(0, 20) || "Joueur";
    store.set("xo-name", name);
  }

  const view = makeGameView($("board"), send);
  let game = gameId(params.get("jeu"));
  let last;
  let ws;
  let retry = 0;
  let link;

  $("game").hidden = false;
  $("room-code").textContent = room;
  setGame(game);
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      $("link").select();
      if (!document.execCommand("copy")) {
        toast("Sélectionne le lien pour le copier");
        return;
      }
    }
    toast("Lien copié !");
  };
  if (navigator.share) {
    $("share").hidden = false;
    $("share").onclick = () => navigator.share({ title: GAMES[game].title, url: link }).catch(() => {});
  }
  $("rematch").onclick = () => send({ type: "rematch" });

  function setGame(id) {
    game = id;
    const info = GAMES[id];
    $("game").dataset.game = id;
    document.title = `${info.title} · Jeux à deux`;
    $("game-title").textContent = info.title;
    $("rules").textContent = info.rules;
    $("pX").querySelector(".mark").textContent = info.marks[0];
    $("pO").querySelector(".mark").textContent = info.marks[1];
    link = roomLink(room, id).href;
    $("link").value = link;
    $("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(`On joue ? ${info.title} · ${link}`);
  }

  function connect() {
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const query = new URLSearchParams({ pid, name, jeu: game });
    ws = new WebSocket(`${protocol}://${location.host}/ws/${room}?${query}`);
    ws.onopen = () => { retry = 0; };
    ws.onmessage = (event) => {
      const state = JSON.parse(event.data);
      if (state.type === "state") render(state);
    };
    ws.onclose = () => {
      $("status").textContent = "Connexion perdue, reconnexion…";
      $("board").inert = true;
      $("rematch").disabled = true;
      setTimeout(connect, Math.min(1000 * 2 ** retry++, 10000));
    };
  }

  function send(message) {
    if (last && ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ ...message, round: last.round, revision: last.revision }));
    }
  }

  function render(state) {
    const id = gameId(state.game);
    if (id !== game) setGame(id);
    if (!last && location.href !== link) history.replaceState(null, "", link);
    const first = !last;
    last = state;
    const { you, players, winner, turn, scores, spectators } = state;
    const ready = Boolean(players.X && players.O);
    const spectator = you === "spectator";
    const other = you === "X" ? "O" : "X";
    const myTurn = ready && !winner && turn === you;
    const quiz = Object.hasOwn(QUIZZES, id);
    $("board").inert = false;
    for (const seat of ["X", "O"]) {
      const el = $("p" + seat);
      const player = players[seat];
      el.querySelector(".pname").textContent = player?.name ?? "En attente…";
      const dot = el.querySelector(".dot");
      dot.classList.toggle("on", Boolean(player?.online));
      dot.setAttribute("aria-label", player?.online ? "En ligne" : "Hors ligne");
      el.querySelector(".score-value").textContent = scores[seat];
      el.querySelector(".score-label").textContent = scores[seat] > 1 ? "victoires" : "victoire";
      el.classList.toggle("me", you === seat);
      el.classList.toggle("active", ready && !winner && (quiz ? !state.view.result && !state.view.answered.includes(seat) : turn === seat));
      const points = el.querySelector(".points");
      const caption = roundPoints(state, seat);
      points.hidden = caption === null;
      points.textContent = caption ?? "";
    }
    $("draws").textContent = scores.draw;

    let status = turnStatus(state, ready, myTurn);
    if (ready && !spectator && !players[other].online && !winner) status += " · Ami hors ligne";
    $("status").textContent = status;
    view.render(state, ready, myTurn);

    const rematch = $("rematch");
    rematch.hidden = !winner || spectator;
    rematch.disabled = state.rematch.includes(you);
    rematch.textContent = rematch.disabled ? "En attente de ton ami…" : state.rematch.includes(other) ? "Accepter la revanche" : "Rejouer";
    $("spectators").hidden = spectators === 0;
    $("spectators").textContent = `${spectators} spectateur${spectators > 1 ? "s" : ""}`;
    if (spectator && first) toast("La partie est complète. Tu peux regarder.");
  }
  connect();
}

function roundPoints(state, seat) {
  const { game, view } = state;
  if (game === "bouchons") return view.placing ? `${view.board.filter((piece) => piece === seat).length}/3 posés` : null;
  if (game === "dames") return `${view.board.filter((piece, index) => piece.toUpperCase() === seat && !view.chain?.taken.includes(index)).length} pièces`;
  const points = view.points?.[seat];
  if (points === undefined) return null;
  if (game === "ludo") return `${points}/4 à l’arrivée`;
  if (game === "memory") return `${points} paire${points > 1 ? "s" : ""}`;
  return `${points} point${points > 1 ? "s" : ""}`;
}

function turnStatus(state, ready, myTurn) {
  const { game, view, winner, you, turn, players } = state;
  if (!ready) return "En attente de ton ami. Partage le lien pour commencer.";
  if (winner === "draw") return "Match nul";
  if (winner) return winner === you ? "Tu as gagné !" : `${players[winner].name} a gagné !`;
  if (Object.hasOwn(QUIZZES, game)) {
    if (view.result) return "Résultat de la question";
    if (you === "spectator") return "Les joueurs répondent";
    return view.answered.includes(you) ? "Réponse envoyée" : "Choisis ta réponse";
  }
  const subject = myTurn ? "À toi" : `Au tour de ${players[turn].name}`;
  if (game === "bouchons") return `${subject} · ${view.placing ? "Pose des bouchons" : "Déplacement des bouchons"}`;
  if (game === "dames" && view.chain) return `${subject} · Continue la prise`;
  if (game === "dames" && view.moves.some((move) => move.capture !== undefined)) return `${subject} · Prise obligatoire`;
  if (game === "memory" && view.waiting) return "Les cartes vont se refermer";
  return myTurn ? "À toi de jouer" : subject;
}

if (room.length >= 4) showRoom();
else showHome();
