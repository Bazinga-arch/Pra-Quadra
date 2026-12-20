import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  buildShuffledDeck,
  getEligibleSlots,
  POOL_MAP,
  ROLE_PLAYER_FALLBACKS,
  scaleBaseValue,
} from './src/shared/players.ts';
import {
  computeMatchMvp,
  createInitialActiveMatch,
  formatClock,
  OT_SECONDS,
  QUARTER_SECONDS,
  simulatePossession,
} from './src/shared/simulator.ts';
import {
  DEFENSE_SCHEMES,
  getBestTacticForManager,
  getMatchupAdvantage,
  TACTIC_LIST,
  TACTICS,
} from './src/shared/tactics.ts';
import type {
  ActiveMatchState,
  BasketballPlayer,
  ClientMessage,
  DefenseSchemeId,
  Manager,
  ManagerTactics,
  Position,
  RoomSettings,
  RoomState,
  ScheduledMatch,
  ServerMessage,
  StandingRow,
} from './src/shared/types.ts';
import { POSITIONS } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MANAGER_COLORS = ['#E86A24', '#3B82A6', '#2D8A57', '#D9A441', '#C44536'];
const BOT_PROFILES = [
  { name: 'Técnico Phil', teamName: 'Chicago Clássico', tactics: 'bola_no_craque' as const },
  { name: 'Técnico Gregg', teamName: 'San Antonio Spurs', tactics: 'pick_and_roll' as const },
  { name: 'Técnico Pat', teamName: 'Showtime Heat', tactics: 'defesa_asfixiante' as const },
  { name: 'Técnico Steve', teamName: 'Baía 3 Pontos', tactics: 'chuva_de_bolas' as const },
];

interface ClientConnection {
  ws: WebSocket;
  roomCode: string | null;
  managerId: string | null;
}

interface InternalRoom {
  state: RoomState;
  deck: BasketballPlayer[];
  deckIndex: number;
  sessionTokens: Map<string, string>; // managerId -> token
  tokenToManager: Map<string, string>; // token -> managerId
  auctionTimer: NodeJS.Timeout | null;
  soldTimer: NodeJS.Timeout | null;
  botTimers: NodeJS.Timeout[];
  matchTimer: NodeJS.Timeout | null;
  halftimeTimer: NodeJS.Timeout | null;
  lastTickSec: number;
  possessionSide: 'home' | 'away';
  eventSeq: number;
  currentScheduleIdx: number;
  lastActivityAt: number;
}

const rooms = new Map<string, InternalRoom>();
const clients = new Set<ClientConnection>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function countEmptySlots(manager: Manager): number {
  return POSITIONS.filter((pos) => !manager.roster[pos]).length;
}

function findAvailableSlot(manager: Manager, player: BasketballPlayer): Position | null {
  const eligible = getEligibleSlots(player);
  for (const pos of eligible) {
    if (!manager.roster[pos]) return pos;
  }
  // Check if shifting an existing flexible player opens one of the eligible slots
  for (const targetPos of eligible) {
    const occupant = manager.roster[targetPos];
    if (!occupant) return targetPos;
    const altEligible = getEligibleSlots(occupant.player).filter((p) => p !== targetPos);
    for (const alt of altEligible) {
      if (!manager.roster[alt]) {
        return targetPos;
      }
    }
  }
  return null;
}

function placePlayerInRoster(manager: Manager, player: BasketballPlayer, paidPrice: number): Position | null {
  const eligible = getEligibleSlots(player);
  for (const pos of eligible) {
    if (!manager.roster[pos]) {
      manager.roster[pos] = { slot: pos, player, paidPrice };
      return pos;
    }
  }
  // Try shifting existing flexible player
  for (const targetPos of eligible) {
    const occupant = manager.roster[targetPos];
    if (occupant) {
      const altEligible = getEligibleSlots(occupant.player).filter((p) => p !== targetPos);
      for (const alt of altEligible) {
        if (!manager.roster[alt]) {
          manager.roster[alt] = { slot: alt, player: occupant.player, paidPrice: occupant.paidPrice };
          manager.roster[targetPos] = { slot: targetPos, player, paidPrice };
          return targetPos;
        }
      }
    }
  }
  return null;
}

function getMaxBid(manager: Manager, player: BasketballPlayer | null): number {
  if (!player) return 0;
  const empty = countEmptySlots(manager);
  if (empty <= 0) return 0;
  if (!findAvailableSlot(manager, player)) return 0;
  return Math.max(0, manager.budget - (empty - 1));
}

function computeRemainingCountsByPos(deck: BasketballPlayer[], startIdx: number): Record<Position, number> {
  const counts: Record<Position, number> = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
  for (let i = startIdx; i < deck.length; i++) {
    counts[deck[i].position] += 1;
  }
  return counts;
}

function computeStandings(room: InternalRoom): StandingRow[] {
  const map = new Map<string, StandingRow>();
  for (const m of room.state.managers) {
    map.set(m.id, {
      managerId: m.id,
      managerName: m.name,
      teamName: m.teamName,
      color: m.color,
      initials: m.initials,
      played: 0,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      diff: 0,
      tablePoints: 0,
    });
  }

  for (const match of room.state.schedule) {
    if (!match.completed || match.isFinal) continue;
    const h = map.get(match.homeId);
    const a = map.get(match.awayId);
    if (!h || !a || match.homeScore === undefined || match.awayScore === undefined) continue;
    h.played += 1;
    a.played += 1;
    h.pointsFor += match.homeScore;
    h.pointsAgainst += match.awayScore;
    a.pointsFor += match.awayScore;
    a.pointsAgainst += match.homeScore;
    if (match.homeScore > match.awayScore) {
      h.wins += 1;
      h.tablePoints += 2;
      a.losses += 1;
    } else {
      a.wins += 1;
      a.tablePoints += 2;
      h.losses += 1;
    }
  }

  const rows = Array.from(map.values()).map((r) => ({
    ...r,
    diff: r.pointsFor - r.pointsAgainst,
  }));

  rows.sort((a, b) => {
    if (b.tablePoints !== a.tablePoints) return b.tablePoints - a.tablePoints;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.diff !== a.diff) return b.diff - a.diff;
    return b.pointsFor - a.pointsFor;
  });

  return rows;
}

function send(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: InternalRoom, extra?: ServerMessage): void {
  room.state.serverNow = Date.now();
  room.state.standings = computeStandings(room);
  for (const client of clients) {
    if (client.roomCode === room.state.code && client.managerId) {
      send(client.ws, {
        type: 'room:state',
        state: room.state,
        youId: client.managerId,
      });
      if (extra) send(client.ws, extra);
    }
  }
}

function broadcastSound(room: InternalRoom, cue: Extract<ServerMessage, { type: 'sound:cue' }>['cue']): void {
  for (const client of clients) {
    if (client.roomCode === room.state.code) {
      send(client.ws, { type: 'sound:cue', cue });
    }
  }
}

function broadcastToast(room: InternalRoom, message: string, tone: 'info' | 'success' | 'warn' = 'info'): void {
  for (const client of clients) {
    if (client.roomCode === room.state.code) {
      send(client.ws, { type: 'room:toast', message, tone });
    }
  }
}

function clearAuctionTimers(room: InternalRoom): void {
  if (room.auctionTimer) {
    clearTimeout(room.auctionTimer);
    room.auctionTimer = null;
  }
  if (room.soldTimer) {
    clearTimeout(room.soldTimer);
    room.soldTimer = null;
  }
  for (const t of room.botTimers) clearTimeout(t);
  room.botTimers = [];
}

function clearMatchTimers(room: InternalRoom): void {
  if (room.matchTimer) {
    clearInterval(room.matchTimer);
    room.matchTimer = null;
  }
  if (room.halftimeTimer) {
    clearTimeout(room.halftimeTimer);
    room.halftimeTimer = null;
  }
}

function pickBestGoToSlot(manager: Manager): Position {
  let best: Position = 'SF';
  let bestVal = -1;
  for (const pos of POSITIONS) {
    const entry = manager.roster[pos];
    if (entry && entry.player.attrs.scoring > bestVal) {
      bestVal = entry.player.attrs.scoring;
      best = pos;
    }
  }
  return best;
}

function applyBotSmartTactics(bot: Manager, opponent?: Manager): void {
  const bestTactic = getBestTacticForManager(bot);
  const candidates = TACTIC_LIST.map((t) => t.id);
  let chosen = bestTactic;
  if (opponent) {
    const counters = candidates.filter(
      (tid) => getMatchupAdvantage(tid, opponent.tactics.tactic) === 'vantagem'
    );
    if (counters.length > 0 && Math.random() < 0.45) {
      chosen = counters[Math.floor(Math.random() * counters.length)];
    }
  }
  const defenses = Object.keys(DEFENSE_SCHEMES) as DefenseSchemeId[];
  bot.tactics = {
    tactic: chosen,
    defense:
      opponent && opponent.tactics.tactic === 'garrafao_pesado'
        ? 'zona_2_3'
        : opponent && opponent.tactics.tactic === 'bola_no_craque'
          ? 'box_and_one'
          : opponent && opponent.tactics.tactic === 'pick_and_roll'
            ? 'troca_total'
            : defenses[Math.floor(Math.random() * defenses.length)],
    goToSlot: pickBestGoToSlot(bot),
    pace:
      chosen === 'contra_ataque' || chosen === 'chuva_de_bolas' || chosen === 'sete_segundos' || chosen === 'showtime'
        ? 'rapido'
        : chosen === 'garrafao_pesado' || chosen === 'defesa_asfixiante' || chosen === 'ataque_no_poste'
          ? 'lento'
          : 'equilibrado',
  };
}

function finishAuctionPhase(room: InternalRoom): void {
  clearAuctionTimers(room);

  // Fill any empty slots with free-agent role players so matches are always 5v5
  for (const m of room.state.managers) {
    for (const pos of POSITIONS) {
      if (!m.roster[pos]) {
        m.roster[pos] = {
          slot: pos,
          player: ROLE_PLAYER_FALLBACKS[pos],
          paidPrice: 0,
        };
      }
    }
    m.tactics.goToSlot = pickBestGoToSlot(m);
    if (m.isBot) {
      applyBotSmartTactics(m);
      m.readyForNext = true;
    } else {
      m.readyForNext = false;
    }
  }

  // Generate Round-Robin schedule + Final placeholder
  room.state.schedule = buildRoundRobinSchedule(room.state.managers);
  room.currentScheduleIdx = 0;
  room.state.auction.currentPlayer = null;
  room.state.phase = 'roster_review';
  broadcastToast(room, 'Leilão encerrado! Ajuste as posições e escolha sua tática.', 'success');
  broadcastRoom(room);
}

function buildRoundRobinSchedule(managers: Manager[]): ScheduledMatch[] {
  const matches: ScheduledMatch[] = [];
  let seq = 1;

  if (managers.length === 2) {
    const [a, b] = managers;
    matches.push({
      id: `m-${seq++}`,
      roundLabel: 'Fase Classificatória · Jogo 1',
      isFinal: false,
      homeId: a.id,
      awayId: b.id,
      homeName: a.teamName,
      awayName: b.teamName,
      completed: false,
    });
    matches.push({
      id: `m-${seq++}`,
      roundLabel: 'Fase Classificatória · Jogo 2',
      isFinal: false,
      homeId: b.id,
      awayId: a.id,
      homeName: b.teamName,
      awayName: a.teamName,
      completed: false,
    });
    return matches;
  }

  // Full round-robin (every manager plays every other manager once)
  const list = [...managers];
  const hasBye = list.length % 2 === 1;
  if (hasBye) {
    list.push({ id: '__BYE__' } as Manager);
  }
  const n = list.length;
  const totalRounds = n - 1;
  for (let round = 0; round < totalRounds; round++) {
    for (let i = 0; i < n / 2; i++) {
      const home = list[i];
      const away = list[n - 1 - i];
      if (home.id === '__BYE__' || away.id === '__BYE__') continue;
      matches.push({
        id: `m-${seq++}`,
        roundLabel: `Rodada ${round + 1}`,
        isFinal: false,
        homeId: home.id,
        awayId: away.id,
        homeName: home.teamName,
        awayName: away.teamName,
        completed: false,
      });
    }
    // Rotate circle method
    const fixed = list[0];
    const rest = list.slice(1);
    const last = rest.pop()!;
    rest.unshift(last);
    list.splice(0, list.length, fixed, ...rest);
  }
  return matches;
}

function getAllEligibleBidders(room: InternalRoom, player: BasketballPlayer): Manager[] {
  return room.state.managers.filter((m) => getMaxBid(m, player) >= 1);
}

function checkAllPassedOrDone(room: InternalRoom): void {
  const auction = room.state.auction;
  const player = auction.currentPlayer;
  if (!player || room.state.phase !== 'auction') return;

  const eligible = getAllEligibleBidders(room, player);
  const activeContenders = eligible.filter(
    (m) => m.id !== auction.highestBidderId && !m.passedCurrent && getMaxBid(m, player) >= auction.currentBid + 1
  );

  if (activeContenders.length === 0) {
    resolveCurrentLot(room);
  }
}

function scheduleBotBids(room: InternalRoom): void {
  for (const t of room.botTimers) clearTimeout(t);
  room.botTimers = [];

  const auction = room.state.auction;
  const player = auction.currentPlayer;
  if (!player || room.state.phase !== 'auction') return;

  const bots = room.state.managers.filter((m) => m.isBot && !m.passedCurrent);
  for (const bot of bots) {
    if (auction.highestBidderId === bot.id) continue;
    const maxAllowed = getMaxBid(bot, player);
    if (maxAllowed < auction.currentBid + 1) {
      bot.passedCurrent = true;
      continue;
    }

    const delay = 1400 + Math.random() * 2400;
    const timer = setTimeout(() => {
      if (room.state.phase !== 'auction') return;
      if (room.state.auction.currentPlayer?.id !== player.id) return;
      if (room.state.auction.highestBidderId === bot.id) return;

      const currentBid = room.state.auction.currentBid;
      const limit = getMaxBid(bot, player);
      if (limit < currentBid + 1) {
        bot.passedCurrent = true;
        checkAllPassedOrDone(room);
        return;
      }

      const emptySlots = countEmptySlots(bot);
      const scaled = scaleBaseValue(player.baseValue, room.state.settings.budget);
      const avgBudgetPerSlot = bot.budget / Math.max(1, emptySlots);
      const scarcityFactor = emptySlots <= 2 ? 1.15 : 0.95;
      const desiredCap = Math.round(
        Math.min(limit, Math.max(scaled * (0.78 + Math.random() * 0.42), avgBudgetPerSlot * (player.overall >= 94 ? 1.25 : 0.85)) * scarcityFactor)
      );

      if (currentBid + 1 <= desiredCap) {
        const jump =
          desiredCap - currentBid > 8 && Math.random() < 0.35
            ? Math.min(limit, currentBid + 2 + Math.floor(Math.random() * 3))
            : currentBid + 1;
        applyBid(room, bot, jump);
      } else {
        bot.passedCurrent = true;
        broadcastRoom(room);
        checkAllPassedOrDone(room);
      }
    }, delay);

    room.botTimers.push(timer);
  }
}

function applyBid(room: InternalRoom, manager: Manager, amount: number): string | null {
  if (room.state.phase !== 'auction' || !room.state.auction.currentPlayer) {
    return 'O leilão não está aberto neste momento.';
  }
  const player = room.state.auction.currentPlayer;
  const maxAllowed = getMaxBid(manager, player);
  if (maxAllowed <= 0) {
    return 'Você já preencheu esta posição no seu quinteto.';
  }
  const cleanAmount = Math.floor(amount);
  const minRequired = room.state.auction.highestBidderId
    ? room.state.auction.currentBid + 1
    : 1;

  if (cleanAmount < minRequired) {
    return `O lance mínimo agora é $${minRequired}.`;
  }
  if (cleanAmount > maxAllowed) {
    return `Lance máximo permitido é $${maxAllowed} (reserva mínima de $1 por vaga vazia).`;
  }

  room.state.auction.currentBid = cleanAmount;
  room.state.auction.highestBidderId = manager.id;
  room.state.auction.highestBidderName = manager.name;
  manager.passedCurrent = false;
  room.state.auction.bidHistory.unshift({
    managerId: manager.id,
    managerName: manager.name,
    amount: cleanAmount,
    timestamp: Date.now(),
  });
  room.state.auction.bidHistory = room.state.auction.bidHistory.slice(0, 12);

  // Reset clock to at least 6s on late bids for dramatic auction battles
  const now = Date.now();
  const remainingMs = room.state.auction.timerEndsAt - now;
  if (remainingMs < 6000) {
    room.state.auction.timerEndsAt = now + 6000;
    room.state.auction.timerDuration = Math.max(room.state.auction.timerDuration, 6);
  }

  room.lastActivityAt = now;
  broadcastSound(room, 'bid');
  broadcastRoom(room);
  scheduleBotBids(room);
  checkAllPassedOrDone(room);
  return null;
}

function resolveCurrentLot(room: InternalRoom): void {
  if (room.state.phase !== 'auction') return;
  clearAuctionTimers(room);

  const auction = room.state.auction;
  const player = auction.currentPlayer;
  if (!player) {
    advanceNextLot(room);
    return;
  }

  if (auction.highestBidderId) {
    const winner = room.state.managers.find((m) => m.id === auction.highestBidderId);
    if (winner) {
      const slot = placePlayerInRoster(winner, player, auction.currentBid);
      winner.budget = Math.max(0, winner.budget - auction.currentBid);
      auction.lastResult = {
        player,
        winnerId: winner.id,
        winnerName: winner.name,
        winnerTeamName: winner.teamName,
        slot,
        price: auction.currentBid,
        sold: true,
      };
      broadcastSound(room, 'sold');
    }
  } else {
    auction.lastResult = {
      player,
      winnerId: null,
      winnerName: null,
      winnerTeamName: null,
      slot: null,
      price: 0,
      sold: false,
    };
    broadcastSound(room, 'unsold');
  }

  room.state.phase = 'auction_sold';
  broadcastRoom(room);

  room.soldTimer = setTimeout(() => {
    advanceNextLot(room);
  }, 2400);
}

function startAuctionTimerTick(room: InternalRoom): void {
  if (room.auctionTimer) clearTimeout(room.auctionTimer);

  const tick = () => {
    if (room.state.phase !== 'auction') return;
    const remMs = room.state.auction.timerEndsAt - Date.now();
    const remSec = Math.ceil(remMs / 1000);
    if (remMs <= 0) {
      resolveCurrentLot(room);
      return;
    }
    if (remSec <= 5 && remSec !== room.lastTickSec) {
      room.lastTickSec = remSec;
      broadcastSound(room, 'tick');
    }
    room.auctionTimer = setTimeout(tick, 250);
  };

  room.lastTickSec = -1;
  room.auctionTimer = setTimeout(tick, 250);
}

function advanceNextLot(room: InternalRoom): void {
  clearAuctionTimers(room);

  const allFull = room.state.managers.every((m) => countEmptySlots(m) === 0);
  if (allFull) {
    finishAuctionPhase(room);
    return;
  }

  // Find next player that at least one manager still needs
  while (room.deckIndex < room.deck.length) {
    const candidate = room.deck[room.deckIndex];
    room.deckIndex += 1;
    const eligible = getAllEligibleBidders(room, candidate);
    if (eligible.length === 0) continue;

    for (const m of room.state.managers) {
      m.passedCurrent = getMaxBid(m, candidate) < 1;
    }

    const duration = room.state.settings.auctionSeconds;
    room.state.auction = {
      currentPlayer: candidate,
      currentBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      timerEndsAt: Date.now() + duration * 1000,
      timerDuration: duration,
      bidHistory: [],
      roundIndex: room.deckIndex,
      totalLots: room.deck.length,
      lastResult: null,
      remainingCountsByPos: computeRemainingCountsByPos(room.deck, room.deckIndex),
    };
    room.state.phase = 'auction';
    room.lastActivityAt = Date.now();
    broadcastRoom(room);
    startAuctionTimerTick(room);
    scheduleBotBids(room);
    return;
  }

  finishAuctionPhase(room);
}

function preparePreMatch(room: InternalRoom): void {
  clearMatchTimers(room);

  // Check if all group matches finished -> generate Final!
  let nextMatch = room.state.schedule.find((m) => !m.completed);
  if (!nextMatch) {
    const finalExists = room.state.schedule.some((m) => m.isFinal);
    if (!finalExists) {
      const standings = computeStandings(room);
      if (standings.length >= 2) {
        const first = standings[0];
        const second = standings[1];
        nextMatch = {
          id: 'match-final',
          roundLabel: 'Grande Final',
          isFinal: true,
          homeId: first.managerId,
          awayId: second.managerId,
          homeName: first.teamName,
          awayName: second.teamName,
          completed: false,
        };
        room.state.schedule.push(nextMatch);
        broadcastToast(
          room,
          `Grande Final definida: ${first.teamName} vs ${second.teamName}!`,
          'success'
        );
      }
    }
  }

  if (!nextMatch) {
    // Tournament over!
    room.state.phase = 'champion';
    broadcastSound(room, 'champion');
    broadcastRoom(room);
    return;
  }

  const home = room.state.managers.find((m) => m.id === nextMatch!.homeId)!;
  const away = room.state.managers.find((m) => m.id === nextMatch!.awayId)!;

  for (const m of room.state.managers) {
    if (m.isBot) {
      const opp = m.id === home.id ? away : m.id === away.id ? home : undefined;
      applyBotSmartTactics(m, opp);
      m.readyForNext = true;
    } else {
      m.readyForNext = false;
    }
  }

  room.state.activeMatch = createInitialActiveMatch(
    nextMatch.id,
    nextMatch.roundLabel,
    nextMatch.isFinal,
    home,
    away,
    room.state.settings.simSpeed
  );
  room.state.phase = 'pre_match';
  room.possessionSide = 'home';
  room.eventSeq = 1;
  broadcastRoom(room);
}

function startLiveMatchSimulation(room: InternalRoom): void {
  clearMatchTimers(room);
  const match = room.state.activeMatch;
  if (!match) return;

  const home = room.state.managers.find((m) => m.id === match.homeId)!;
  const away = room.state.managers.find((m) => m.id === match.awayId)!;

  match.homeTactics = { ...home.tactics };
  match.awayTactics = { ...away.tactics };
  match.speed = room.state.settings.simSpeed;

  if (match.events.length === 0) {
    match.events.push({
      id: `ev-${room.eventSeq++}`,
      quarter: 1,
      clockSec: QUARTER_SECONDS,
      clockLabel: formatClock(QUARTER_SECONDS),
      teamSide: 'neutral',
      teamName: '',
      type: 'quarter_start',
      pointsScored: 0,
      homeScore: 0,
      awayScore: 0,
      description: `Bola ao alto! Começa o 1º quarto de ${match.roundLabel}: ${home.teamName} vs ${away.teamName}.`,
      courtX: 50,
      courtY: 25,
    });
  }

  room.state.phase = 'match_live';
  broadcastRoom(room);

  const stepInterval = () => (match.speed === 4 ? 260 : match.speed === 2 ? 560 : 1050);

  const scheduleTick = () => {
    clearMatchTimers(room);
    room.matchTimer = setInterval(() => {
      advanceMatchOnePossession(room);
    }, stepInterval());
  };

  scheduleTick();
}

function finishActiveMatch(room: InternalRoom): void {
  clearMatchTimers(room);
  const match = room.state.activeMatch;
  if (!match) return;

  // Ensure no tie
  if (match.homeScore === match.awayScore) {
    match.homeScore += 2;
    const qIdx = match.quarter - 1;
    if (match.quarterScores.home[qIdx] !== undefined) {
      match.quarterScores.home[qIdx] += 2;
    }
  }

  match.winnerId = match.homeScore > match.awayScore ? match.homeId : match.awayId;
  match.mvp = computeMatchMvp(match);

  const scheduled = room.state.schedule.find((s) => s.id === match.matchId);
  if (scheduled) {
    scheduled.completed = true;
    scheduled.homeScore = match.homeScore;
    scheduled.awayScore = match.awayScore;
    scheduled.winnerId = match.winnerId;
    scheduled.mvp = match.mvp;
    scheduled.quarterScores = match.quarterScores;
  }

  const endEvent = {
    id: `ev-${room.eventSeq++}`,
    quarter: match.quarter,
    clockSec: 0,
    clockLabel: '00:00',
    teamSide: 'neutral' as const,
    teamName: '',
    type: 'final_buzzer' as const,
    pointsScored: 0,
    homeScore: match.homeScore,
    awayScore: match.awayScore,
    description: `Fim de jogo! ${match.winnerId === match.homeId ? match.homeName : match.awayName} vence por ${Math.max(match.homeScore, match.awayScore)} a ${Math.min(match.homeScore, match.awayScore)}.`,
    courtX: 50,
    courtY: 25,
    highlight: true,
  };
  match.events.push(endEvent);
  match.lastEvent = endEvent;

  if (match.isFinal) {
    room.state.championId = match.winnerId;
    room.state.finalsMvp = match.mvp ?? null;
    room.state.phase = 'champion';
    broadcastSound(room, 'champion');
  } else {
    room.state.phase = 'match_end';
    broadcastSound(room, 'buzzer');
  }

  broadcastRoom(room);
}

function advanceMatchOnePossession(room: InternalRoom): void {
  const match = room.state.activeMatch;
  if (!match || room.state.phase !== 'match_live') return;

  const home = room.state.managers.find((m) => m.id === match.homeId)!;
  const away = room.state.managers.find((m) => m.id === match.awayId)!;

  if (match.clockSec <= 0) {
    // End of quarter
    if (match.quarter === 2) {
      // Halftime tactical timeout window!
      clearMatchTimers(room);
      const qEnd = {
        id: `ev-${room.eventSeq++}`,
        quarter: 2,
        clockSec: 0,
        clockLabel: '00:00',
        teamSide: 'neutral' as const,
        teamName: '',
        type: 'timeout' as const,
        pointsScored: 0,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        description: 'Intervalo! Os técnicos têm um tempo para ajustar a tática e a defesa.',
        courtX: 50,
        courtY: 25,
        highlight: true,
      };
      match.events.push(qEnd);
      match.lastEvent = qEnd;
      match.quarter = 3;
      match.clockSec = QUARTER_SECONDS;
      match.quarterScores.home.push(0);
      match.quarterScores.away.push(0);
      match.halftimeReadyIds = room.state.managers.filter((m) => m.isBot).map((m) => m.id);
      match.halftimeEndsAt = Date.now() + 25000;
      room.state.phase = 'match_halftime';

      // Bots react to halftime score
      for (const m of [home, away]) {
        if (m.isBot) {
          const opp = m.id === home.id ? away : home;
          const myScore = m.id === home.id ? match.homeScore : match.awayScore;
          const oppScore = m.id === home.id ? match.awayScore : match.homeScore;
          if (myScore < oppScore) {
            applyBotSmartTactics(m, opp);
          }
        }
      }

      broadcastSound(room, 'buzzer');
      broadcastRoom(room);

      room.halftimeTimer = setTimeout(() => {
        if (room.state.phase === 'match_halftime') {
          startLiveMatchSimulation(room);
        }
      }, 25000);
      return;
    }

    if (match.quarter >= 4 && match.homeScore !== match.awayScore) {
      finishActiveMatch(room);
      return;
    }

    // Start next quarter or OT
    match.quarter += 1;
    match.clockSec = match.quarter >= 5 ? OT_SECONDS : QUARTER_SECONDS;
    match.quarterScores.home.push(0);
    match.quarterScores.away.push(0);
    const label = match.quarter >= 5 ? `Prorrogação ${match.quarter - 4}` : `${match.quarter}º Quarto`;
    const qStart = {
      id: `ev-${room.eventSeq++}`,
      quarter: match.quarter,
      clockSec: match.clockSec,
      clockLabel: formatClock(match.clockSec),
      teamSide: 'neutral' as const,
      teamName: '',
      type: 'quarter_start' as const,
      pointsScored: 0,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
      description: `Começa o ${label}! ${match.homeName} ${match.homeScore} × ${match.awayScore} ${match.awayName}.`,
      courtX: 50,
      courtY: 25,
    };
    match.events.push(qStart);
    match.lastEvent = qStart;
    broadcastSound(room, 'buzzer');
    broadcastRoom(room);
    return;
  }

  // Run a crisp 4-possession burst per broadcast tick so full 48-min NBA games finish swiftly
  // with authentic 100-130 team scores and 25-45 PTS star performances.
  const burstCount = match.clockSec <= 40 ? 1 : 4;
  let featuredEvent = null;
  let hasThree = false;
  let hasBucket = false;

  for (let i = 0; i < burstCount; i++) {
    if (match.clockSec <= 0) break;
    const { event, elapsedSec } = simulatePossession(
      match,
      home,
      away,
      room.possessionSide,
      room.eventSeq++
    );
    match.clockSec = Math.max(0, match.clockSec - elapsedSec);
    room.possessionSide = room.possessionSide === 'home' ? 'away' : 'home';

    if (event.type === 'made_3') hasThree = true;
    if (event.type === 'made_2' || event.type === 'dunk') hasBucket = true;

    // Push highlight plays and the final play of the burst to the feed
    if (event.highlight || i === burstCount - 1 || match.clockSec <= 0) {
      match.events.push(event);
    }
    if (!featuredEvent || event.highlight || (!featuredEvent.highlight && event.pointsScored >= featuredEvent.pointsScored)) {
      featuredEvent = event;
    }
  }

  if (match.events.length > 90) {
    match.events = match.events.slice(-90);
  }
  if (featuredEvent) {
    match.lastEvent = featuredEvent;
  }

  if (hasThree) {
    broadcastSound(room, 'three');
  } else if (hasBucket) {
    broadcastSound(room, 'bucket');
  }

  broadcastRoom(room);
}

function skipActiveMatchToEnd(room: InternalRoom): void {
  const match = room.state.activeMatch;
  if (!match) return;
  clearMatchTimers(room);

  const home = room.state.managers.find((m) => m.id === match.homeId)!;
  const away = room.state.managers.find((m) => m.id === match.awayId)!;
  match.homeTactics = { ...home.tactics };
  match.awayTactics = { ...away.tactics };

  let safety = 0;
  while (safety < 450) {
    safety += 1;
    if (match.clockSec <= 0) {
      if (match.quarter >= 4 && match.homeScore !== match.awayScore) break;
      match.quarter += 1;
      match.clockSec = match.quarter >= 5 ? OT_SECONDS : QUARTER_SECONDS;
      match.quarterScores.home.push(0);
      match.quarterScores.away.push(0);
      continue;
    }
    const { event, elapsedSec } = simulatePossession(
      match,
      home,
      away,
      room.possessionSide,
      room.eventSeq++
    );
    match.clockSec = Math.max(0, match.clockSec - elapsedSec);
    match.events.push(event);
    room.possessionSide = room.possessionSide === 'home' ? 'away' : 'home';
  }

  if (match.events.length > 80) {
    match.events = match.events.slice(-80);
  }
  finishActiveMatch(room);
}

function makeDefaultTactics(): ManagerTactics {
  return {
    tactic: 'pick_and_roll',
    defense: 'individual',
    goToSlot: 'SF',
    pace: 'equilibrado',
  };
}

function createEmptyRoom(settings?: Partial<RoomSettings>): InternalRoom {
  const code = generateRoomCode();
  const budget = Math.max(50, Math.min(1000, Math.round(Number(settings?.budget ?? 100))));
  const pool =
    settings?.pool && settings.pool in POOL_MAP
      ? settings.pool
      : 'mixed';
  const auctionSeconds = Math.max(8, Math.min(20, Math.round(Number(settings?.auctionSeconds ?? 12))));

  const state: RoomState = {
    code,
    phase: 'lobby',
    settings: {
      budget,
      pool,
      auctionSeconds,
      maxPlayers: 5,
      simSpeed: 2,
    },
    managers: [],
    auction: {
      currentPlayer: null,
      currentBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      timerEndsAt: 0,
      timerDuration: auctionSeconds,
      bidHistory: [],
      roundIndex: 0,
      totalLots: 0,
      lastResult: null,
      remainingCountsByPos: { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 },
    },
    schedule: [],
    standings: [],
    activeMatch: null,
    championId: null,
    finalsMvp: null,
    serverNow: Date.now(),
  };

  const room: InternalRoom = {
    state,
    deck: [],
    deckIndex: 0,
    sessionTokens: new Map(),
    tokenToManager: new Map(),
    auctionTimer: null,
    soldTimer: null,
    botTimers: [],
    matchTimer: null,
    halftimeTimer: null,
    lastTickSec: -1,
    possessionSide: 'home',
    eventSeq: 1,
    currentScheduleIdx: 0,
    lastActivityAt: Date.now(),
  };

  rooms.set(code, room);
  return room;
}

function handleMessage(conn: ClientConnection, raw: string): void {
  let msg: ClientMessage;
  try {
    msg = JSON.parse(raw) as ClientMessage;
  } catch {
    send(conn.ws, { type: 'room:error', message: 'Mensagem inválida.' });
    return;
  }

  if (msg.type === 'room:create') {
    const cleanName = (msg.name || '').trim().slice(0, 22);
    if (!cleanName) {
      send(conn.ws, { type: 'room:error', message: 'Informe o seu nome para criar a sala.' });
      return;
    }
    const room = createEmptyRoom(msg.settings);
    const managerId = crypto.randomUUID();
    const token = crypto.randomBytes(16).toString('hex');
    const teamName = (msg.teamName || `${cleanName} Five`).trim().slice(0, 26);

    const manager: Manager = {
      id: managerId,
      name: cleanName,
      teamName,
      color: MANAGER_COLORS[0],
      initials: getInitials(cleanName),
      isHost: true,
      isBot: false,
      connected: true,
      budget: room.state.settings.budget,
      startingBudget: room.state.settings.budget,
      roster: {},
      passedCurrent: false,
      tactics: makeDefaultTactics(),
      readyForNext: false,
    };

    room.state.managers.push(manager);
    room.sessionTokens.set(managerId, token);
    room.tokenToManager.set(token, managerId);

    conn.roomCode = room.state.code;
    conn.managerId = managerId;

    send(conn.ws, {
      type: 'room:state',
      state: room.state,
      youId: managerId,
      sessionToken: token,
    });
    return;
  }

  if (msg.type === 'room:join') {
    const code = (msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      send(conn.ws, { type: 'room:error', message: `Sala "${code}" não encontrada.` });
      return;
    }

    // Check reconnection via sessionToken first
    if (msg.sessionToken && room.tokenToManager.has(msg.sessionToken)) {
      const existingId = room.tokenToManager.get(msg.sessionToken)!;
      const existing = room.state.managers.find((m) => m.id === existingId);
      if (existing) {
        existing.connected = true;
        conn.roomCode = code;
        conn.managerId = existing.id;
        send(conn.ws, {
          type: 'room:state',
          state: room.state,
          youId: existing.id,
          sessionToken: msg.sessionToken,
        });
        broadcastRoom(room);
        return;
      }
    }

    if (room.state.phase !== 'lobby') {
      send(conn.ws, { type: 'room:error', message: 'O leilão desta sala já começou.' });
      return;
    }

    if (room.state.managers.length >= room.state.settings.maxPlayers) {
      send(conn.ws, { type: 'room:error', message: 'A sala já atingiu o limite máximo de 5 pessoas.' });
      return;
    }

    const cleanName = (msg.name || '').trim().slice(0, 22);
    if (!cleanName) {
      send(conn.ws, { type: 'room:error', message: 'Informe o seu nome para entrar na sala.' });
      return;
    }

    const managerId = crypto.randomUUID();
    const token = crypto.randomBytes(16).toString('hex');
    const color = MANAGER_COLORS[room.state.managers.length % MANAGER_COLORS.length];
    const teamName = (msg.teamName || `${cleanName} Five`).trim().slice(0, 26);

    const manager: Manager = {
      id: managerId,
      name: cleanName,
      teamName,
      color,
      initials: getInitials(cleanName),
      isHost: false,
      isBot: false,
      connected: true,
      budget: room.state.settings.budget,
      startingBudget: room.state.settings.budget,
      roster: {},
      passedCurrent: false,
      tactics: makeDefaultTactics(),
      readyForNext: false,
    };

    room.state.managers.push(manager);
    room.sessionTokens.set(managerId, token);
    room.tokenToManager.set(token, managerId);

    conn.roomCode = code;
    conn.managerId = managerId;

    send(conn.ws, {
      type: 'room:state',
      state: room.state,
      youId: managerId,
      sessionToken: token,
    });
    broadcastToast(room, `${cleanName} entrou na sala!`, 'info');
    broadcastRoom(room);
    return;
  }

  // All subsequent messages require an active room membership
  if (!conn.roomCode || !conn.managerId) return;
  const room = rooms.get(conn.roomCode);
  if (!room) return;
  const manager = room.state.managers.find((m) => m.id === conn.managerId);
  if (!manager) return;

  room.lastActivityAt = Date.now();

  if (msg.type === 'room:leave') {
    manager.connected = false;
    conn.roomCode = null;
    conn.managerId = null;
    if (room.state.phase === 'lobby' && !manager.isHost) {
      room.state.managers = room.state.managers.filter((m) => m.id !== manager.id);
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:update_profile') {
    const tName = (msg.teamName || '').trim().slice(0, 26);
    if (tName) manager.teamName = tName;
    if (msg.color && MANAGER_COLORS.includes(msg.color)) manager.color = msg.color;
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:update_settings') {
    if (!manager.isHost || room.state.phase !== 'lobby') return;
    if (msg.settings.budget !== undefined) {
      const b = Math.max(50, Math.min(1000, Math.round(Number(msg.settings.budget))));
      room.state.settings.budget = b;
      for (const m of room.state.managers) {
        m.budget = b;
        m.startingBudget = b;
      }
    }
    if (msg.settings.pool) {
      room.state.settings.pool = msg.settings.pool;
    }
    if (msg.settings.auctionSeconds !== undefined) {
      room.state.settings.auctionSeconds = Math.max(
        8,
        Math.min(20, Math.round(Number(msg.settings.auctionSeconds)))
      );
      room.state.auction.timerDuration = room.state.settings.auctionSeconds;
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:add_bot') {
    if (!manager.isHost || room.state.phase !== 'lobby') return;
    if (room.state.managers.length >= room.state.settings.maxPlayers) {
      send(conn.ws, { type: 'room:error', message: 'A sala já está com 5 participantes.' });
      return;
    }
    const usedNames = new Set(room.state.managers.map((m) => m.name));
    const profile =
      BOT_PROFILES.find((p) => !usedNames.has(p.name)) || {
        name: `Bot Técnico ${room.state.managers.length}`,
        teamName: `Time CPU ${room.state.managers.length}`,
        tactics: 'pick_and_roll' as const,
      };
    const botId = `bot-${crypto.randomUUID().slice(0, 8)}`;
    const color = MANAGER_COLORS[room.state.managers.length % MANAGER_COLORS.length];
    room.state.managers.push({
      id: botId,
      name: profile.name,
      teamName: profile.teamName,
      color,
      initials: getInitials(profile.name),
      isHost: false,
      isBot: true,
      connected: true,
      budget: room.state.settings.budget,
      startingBudget: room.state.settings.budget,
      roster: {},
      passedCurrent: false,
      tactics: {
        tactic: profile.tactics,
        defense: 'individual',
        goToSlot: 'SF',
        pace: 'equilibrado',
      },
      readyForNext: true,
    });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:remove_bot') {
    if (!manager.isHost || room.state.phase !== 'lobby') return;
    room.state.managers = room.state.managers.filter((m) => !(m.id === msg.botId && m.isBot));
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'auction:start') {
    if (!manager.isHost || room.state.phase !== 'lobby') return;
    if (room.state.managers.length < 2) {
      send(conn.ws, {
        type: 'room:error',
        message: 'É preciso pelo menos 2 participantes na sala (convide amigos ou adicione um bot).',
      });
      return;
    }
    for (const m of room.state.managers) {
      m.budget = room.state.settings.budget;
      m.startingBudget = room.state.settings.budget;
      m.roster = {};
      m.passedCurrent = false;
      m.readyForNext = false;
    }
    room.deck = buildShuffledDeck(room.state.settings.pool, room.state.managers.length);
    room.deckIndex = 0;
    room.state.schedule = [];
    room.state.championId = null;
    room.state.finalsMvp = null;
    advanceNextLot(room);
    return;
  }

  if (msg.type === 'auction:bid') {
    const err = applyBid(room, manager, msg.amount);
    if (err) {
      send(conn.ws, { type: 'room:error', message: err });
    }
    return;
  }

  if (msg.type === 'auction:pass') {
    if (room.state.phase !== 'auction') return;
    if (room.state.auction.highestBidderId === manager.id) return;
    manager.passedCurrent = true;
    broadcastRoom(room);
    checkAllPassedOrDone(room);
    return;
  }

  if (msg.type === 'roster:swap') {
    const a = manager.roster[msg.slotA];
    const b = manager.roster[msg.slotB];
    if (!a || !b) return;
    const canAInB = getEligibleSlots(a.player).includes(msg.slotB);
    const canBInA = getEligibleSlots(b.player).includes(msg.slotA);
    if (!canAInB || !canBInA) {
      send(conn.ws, {
        type: 'room:error',
        message: 'Esses jogadores não atuam nas posições trocadas.',
      });
      return;
    }
    manager.roster[msg.slotA] = { ...b, slot: msg.slotA };
    manager.roster[msg.slotB] = { ...a, slot: msg.slotB };
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'tactics:update') {
    if (msg.tactics.tactic && TACTICS[msg.tactics.tactic]) {
      manager.tactics.tactic = msg.tactics.tactic;
    }
    if (msg.tactics.defense && msg.tactics.defense in DEFENSE_SCHEMES) {
      manager.tactics.defense = msg.tactics.defense;
    }
    if (msg.tactics.goToSlot && POSITIONS.includes(msg.tactics.goToSlot)) {
      manager.tactics.goToSlot = msg.tactics.goToSlot;
    }
    if (
      msg.tactics.pace === 'lento' ||
      msg.tactics.pace === 'equilibrado' ||
      msg.tactics.pace === 'rapido'
    ) {
      manager.tactics.pace = msg.tactics.pace;
    }
    if (room.state.activeMatch) {
      if (room.state.activeMatch.homeId === manager.id) {
        room.state.activeMatch.homeTactics = { ...manager.tactics };
      }
      if (room.state.activeMatch.awayId === manager.id) {
        room.state.activeMatch.awayTactics = { ...manager.tactics };
      }
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'roster:ready') {
    if (room.state.phase === 'roster_review') {
      manager.readyForNext = true;
      const allHumansReady = room.state.managers
        .filter((m) => !m.isBot)
        .every((m) => m.readyForNext);
      if (allHumansReady || manager.isHost) {
        preparePreMatch(room);
      } else {
        broadcastRoom(room);
      }
      return;
    }
  }

  if (msg.type === 'match:start_now') {
    if (room.state.phase !== 'pre_match') return;
    manager.readyForNext = true;
    const active = room.state.activeMatch;
    if (!active) return;
    const participantsReady = room.state.managers
      .filter((m) => !m.isBot && (m.id === active.homeId || m.id === active.awayId))
      .every((m) => m.readyForNext);
    if (participantsReady || manager.isHost) {
      startLiveMatchSimulation(room);
    } else {
      broadcastRoom(room);
    }
    return;
  }

  if (msg.type === 'match:set_speed') {
    room.state.settings.simSpeed = msg.speed;
    if (room.state.activeMatch) {
      room.state.activeMatch.speed = msg.speed;
      if (room.state.phase === 'match_live') {
        startLiveMatchSimulation(room);
        return;
      }
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'match:skip') {
    if (room.state.phase === 'match_live' || room.state.phase === 'match_halftime' || room.state.phase === 'pre_match') {
      skipActiveMatchToEnd(room);
    }
    return;
  }

  if (msg.type === 'match:halftime_ready') {
    if (room.state.phase !== 'match_halftime' || !room.state.activeMatch) return;
    const list = room.state.activeMatch.halftimeReadyIds;
    if (!list.includes(manager.id)) list.push(manager.id);
    const active = room.state.activeMatch;
    const participantsReady = room.state.managers
      .filter((m) => !m.isBot && (m.id === active.homeId || m.id === active.awayId))
      .every((m) => list.includes(m.id));
    if (participantsReady || manager.isHost) {
      startLiveMatchSimulation(room);
    } else {
      broadcastRoom(room);
    }
    return;
  }

  if (msg.type === 'match:next') {
    if (room.state.phase !== 'match_end') return;
    preparePreMatch(room);
    return;
  }

  if (msg.type === 'room:restart') {
    if (!manager.isHost) return;
    clearAuctionTimers(room);
    clearMatchTimers(room);
    room.state.phase = 'lobby';
    room.state.schedule = [];
    room.state.standings = [];
    room.state.activeMatch = null;
    room.state.championId = null;
    room.state.finalsMvp = null;
    room.state.auction.currentPlayer = null;
    room.state.auction.lastResult = null;
    room.state.auction.bidHistory = [];
    for (const m of room.state.managers) {
      m.budget = room.state.settings.budget;
      m.startingBudget = room.state.settings.budget;
      m.roster = {};
      m.passedCurrent = false;
      m.readyForNext = m.isBot;
    }
    broadcastToast(room, 'Nova rodada aberta! Ajustem o orçamento para o próximo leilão.', 'info');
    broadcastRoom(room);
  }
}

// Periodically clean up idle empty rooms (older than 2 hours)
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.state.managers.some((m) => !m.isBot && m.connected);
    if (!anyConnected && room.lastActivityAt < cutoff) {
      clearAuctionTimers(room);
      clearMatchTimers(room);
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = (req.params.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Sala não encontrada.' });
      return;
    }
    res.json({
      code: room.state.code,
      phase: room.state.phase,
      count: room.state.managers.length,
      maxPlayers: room.state.settings.maxPlayers,
      budget: room.state.settings.budget,
      pool: room.state.settings.pool,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws) => {
    const conn: ClientConnection = { ws, roomCode: null, managerId: null };
    clients.add(conn);

    ws.on('message', (data) => {
      handleMessage(conn, String(data));
    });

    ws.on('close', () => {
      clients.delete(conn);
      if (conn.roomCode && conn.managerId) {
        const room = rooms.get(conn.roomCode);
        if (room) {
          const manager = room.state.managers.find((m) => m.id === conn.managerId);
          if (manager) {
            manager.connected = false;
            broadcastRoom(room);
          }
        }
      }
    });
  });

  server.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      return;
    }
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: {
          server,
          path: '/__vite_hmr',
        },
      } as Record<string, unknown>,
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Pra Quadra server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
