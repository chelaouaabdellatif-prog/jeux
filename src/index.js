import { DurableObject } from "cloudflare:workers";
import { gameId } from "../public/game-info.js";
import { opponent } from "./boards.js";
import { advanceDeadline, newRound, nextDeadline, playRound, roundView, startQuestion } from "./round.js";

const EXPIRE_MS = 24 * 60 * 60 * 1000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/ws\/([A-Za-z0-9]{4,12})$/);
    if (match) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("WebSocket attendu", { status: 426 });
      }
      const room = match[1].toUpperCase();
      return env.GAME.get(env.GAME.idFromName(room)).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

function freshState(game) {
  return {
    game,
    players: { X: null, O: null },
    starter: "X",
    scores: { X: 0, O: 0, draw: 0 },
    round: 0,
    revision: 0,
    ...newRound(game, "X"),
  };
}

function cleanName(name) {
  if (typeof name !== "string") return "";
  return name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20);
}

function seatOf(state, pid) {
  if (!pid) return null;
  if (state.players.X?.pid === pid) return "X";
  if (state.players.O?.pid === pid) return "O";
  return null;
}

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get("state");
      // Les salons créés avant l'ajout du catalogue restent des parties de morpion.
      this.state = saved ? { game: "morpion", round: 0, revision: 0, ...saved } : null;
    });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const pid = (url.searchParams.get("pid") || "").slice(0, 64);
    if (!pid) return new Response("pid manquant", { status: 400 });
    const name = cleanName(url.searchParams.get("name")) || "Joueur";
    const now = Date.now();
    const state = this.state ??= freshState(gameId(url.searchParams.get("jeu")));
    this.tick(now);

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid });

    const seat = seatOf(state, pid) ?? (!state.players.X ? "X" : !state.players.O ? "O" : null);
    if (seat) state.players[seat] = { pid, name };
    if (state.quiz?.start === null && state.players.X && state.players.O) startQuestion(state, now);

    await this.save(now);
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let message;
    try { message = JSON.parse(raw); } catch { return; }
    if (!message || typeof message !== "object") return;

    const state = this.state;
    const seat = seatOf(state, ws.deserializeAttachment()?.pid);
    if (!seat) return;
    const now = Date.now();
    const ticked = this.tick(now);
    const validRound = message.round === state.round || (state.game === "morpion" && message.round === undefined);
    if (validRound && this.apply(seat, message, now)) {
      state.revision++;
    } else if (!ticked) {
      return;
    }
    await this.save(now);
    this.broadcast();
  }

  apply(seat, message, now) {
    const state = this.state;
    if (message.type === "rematch") {
      if (!state.winner || state.rematch.includes(seat)) return false;
      state.rematch.push(seat);
      if (state.rematch.length === 2) {
        state.starter = opponent(state.starter);
        state.round++;
        Object.assign(state, newRound(state.game, state.starter));
        startQuestion(state, now);
      }
      return true;
    }
    if (message.type === "rename") {
      const name = cleanName(message.name);
      if (!name) return false;
      state.players[seat].name = name;
      return true;
    }
    const legacyMove = state.game === "morpion" && message.revision === undefined;
    if (!state.quiz && message.revision !== state.revision && !legacyMove) return false;
    if (!playRound(state, seat, message, now)) return false;
    if (state.winner) state.scores[state.winner]++;
    return true;
  }

  tick(now) {
    const state = this.state;
    if (!advanceDeadline(state, now)) return false;
    state.revision++;
    if (state.winner) state.scores[state.winner]++;
    return true;
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 ? 1000 : code, "bye"); } catch {}
    this.broadcast(ws);
  }

  async webSocketError(ws) {
    this.broadcast(ws);
  }

  async alarm() {
    if (!this.state) return;
    const now = Date.now();
    const expiresAt = this.state.expiresAt ?? now;
    const active = this.ctx.getWebSockets().length > 0;
    if (!active && expiresAt <= now) {
      await this.ctx.storage.deleteAll();
      this.state = null;
      return;
    }
    const changed = this.tick(now);
    if (expiresAt <= now) {
      await this.save(now);
    } else {
      if (changed) await this.ctx.storage.put("state", this.state);
      await this.schedule(expiresAt);
    }
    if (changed) this.broadcast();
  }

  async schedule(expiresAt) {
    await this.ctx.storage.setAlarm(Math.min(expiresAt, nextDeadline(this.state) ?? expiresAt));
  }

  async save(now) {
    this.state.expiresAt = now + EXPIRE_MS;
    await this.ctx.storage.put("state", this.state);
    await this.schedule(this.state.expiresAt);
  }

  broadcast(closing) {
    const state = this.state;
    if (!state) return;
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== closing);
    const online = new Set(sockets.map((ws) => ws.deserializeAttachment()?.pid));
    const players = {};
    for (const seat of ["X", "O"]) {
      const player = state.players[seat];
      players[seat] = player ? { name: player.name, online: online.has(player.pid) } : null;
    }
    const base = {
      type: "state",
      game: state.game,
      round: state.round,
      revision: state.revision,
      players,
      turn: state.turn,
      winner: state.winner,
      line: state.line,
      scores: state.scores,
      rematch: state.rematch,
      spectators: sockets.filter((ws) => !seatOf(state, ws.deserializeAttachment()?.pid)).length,
      view: roundView(state, Date.now()),
      // Compatibilité avec les anciens clients du morpion.
      ...(state.game === "morpion" ? { board: state.board } : {}),
    };
    for (const ws of sockets) {
      const you = seatOf(state, ws.deserializeAttachment()?.pid) ?? "spectator";
      const choice = state.quiz?.answers[you]?.choice;
      try {
        ws.send(JSON.stringify({ ...base, you, choice }));
      } catch {}
    }
  }
}
