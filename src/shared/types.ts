export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export type PlayerPool =
  | 'mixed'
  | 'legends'
  | 'current'
  | 'era_steph'
  | 'era_lebron'
  | 'era_kobe'
  | 'era_jordan'
  | 'era_magic_bird';

export type TacticId =
  | 'chuva_de_bolas'
  | 'garrafao_pesado'
  | 'contra_ataque'
  | 'defesa_asfixiante'
  | 'pick_and_roll'
  | 'bola_no_craque'
  | 'triangulo_ofensivo'
  | 'sete_segundos'
  | 'showtime'
  | 'cinco_abertos'
  | 'movimento_de_bola'
  | 'ataque_no_poste';

export type DefenseSchemeId =
  | 'individual'
  | 'zona_2_3'
  | 'pressao_alta'
  | 'box_and_one'
  | 'troca_total';

export type RoomPhase =
  | 'lobby'
  | 'auction'
  | 'auction_sold'
  | 'roster_review'
  | 'pre_match'
  | 'match_live'
  | 'match_halftime'
  | 'match_end'
  | 'champion';

export interface PlayerAttributes {
  scoring: number;     // Finalização / pontuação geral (50-99)
  shooting: number;    // Arremesso de 3pts e média distância (40-99)
  playmaking: number;  // Visão de jogo e passe (40-99)
  defense: number;     // Marcação e proteção de aro (40-99)
  rebounding: number;  // Rebote ofensivo e defensivo (40-99)
  athleticism: number; // Velocidade, explosão e transição (45-99)
}

export interface BasketballPlayer {
  id: string;
  name: string;
  shortName: string;
  number: string;
  teamCode: string;
  teamName: string;
  teamColor: string;
  era: 'legend' | 'current';
  position: Position;
  secondaryPosition?: Position;
  overall: number;
  baseValue: number;
  height: string;
  country: string;
  signature: string;
  tier: 'ouro' | 'elite' | 'craque' | 'apoio';
  attrs: PlayerAttributes;
}

export interface RosterEntry {
  slot: Position;
  player: BasketballPlayer;
  paidPrice: number;
}

export interface ManagerTactics {
  tactic: TacticId;
  defense: DefenseSchemeId;
  goToSlot: Position;
  pace: 'lento' | 'equilibrado' | 'rapido';
}

export interface Manager {
  id: string;
  name: string;
  teamName: string;
  color: string;
  initials: string;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
  budget: number;
  startingBudget: number;
  roster: Partial<Record<Position, RosterEntry>>;
  passedCurrent: boolean;
  tactics: ManagerTactics;
  readyForNext: boolean;
}

export interface RoomSettings {
  budget: number;
  pool: PlayerPool;
  auctionSeconds: number;
  maxPlayers: number;
  simSpeed: 1 | 2 | 4;
}

export interface AuctionBid {
  managerId: string;
  managerName: string;
  amount: number;
  timestamp: number;
}

export interface AuctionState {
  currentPlayer: BasketballPlayer | null;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  timerEndsAt: number;
  timerDuration: number;
  bidHistory: AuctionBid[];
  roundIndex: number;
  totalLots: number;
  lastResult: {
    player: BasketballPlayer;
    winnerId: string | null;
    winnerName: string | null;
    winnerTeamName: string | null;
    slot: Position | null;
    price: number;
    sold: boolean;
  } | null;
  remainingCountsByPos: Record<Position, number>;
}

export interface PlayerBoxScore {
  playerId: string;
  name: string;
  shortName: string;
  position: Position;
  number: string;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
}

export type PlayEventType =
  | 'made_2'
  | 'made_3'
  | 'dunk'
  | 'miss'
  | 'free_throw'
  | 'turnover'
  | 'steal'
  | 'block'
  | 'quarter_start'
  | 'quarter_end'
  | 'timeout'
  | 'final_buzzer';

export interface PlayEvent {
  id: string;
  quarter: number;
  clockSec: number;
  clockLabel: string;
  teamSide: 'home' | 'away' | 'neutral';
  teamName: string;
  type: PlayEventType;
  pointsScored: number;
  homeScore: number;
  awayScore: number;
  description: string;
  actorId?: string;
  actorName?: string;
  courtX: number; // 0..100
  courtY: number; // 0..50
  highlight?: boolean;
}

export interface ScheduledMatch {
  id: string;
  roundLabel: string;
  isFinal: boolean;
  isThirdPlace?: boolean;
  homeId: string;
  awayId: string;
  homeName: string;
  awayName: string;
  homeScore?: number;
  awayScore?: number;
  winnerId?: string;
  completed: boolean;
  mvp?: {
    playerId: string;
    playerName: string;
    teamName: string;
    line: string;
  };
  quarterScores?: { home: number[]; away: number[] };
}

export interface ActiveMatchState {
  matchId: string;
  roundLabel: string;
  isFinal: boolean;
  homeId: string;
  awayId: string;
  homeName: string;
  awayName: string;
  homeColor: string;
  awayColor: string;
  homeTactics: ManagerTactics;
  awayTactics: ManagerTactics;
  homeScore: number;
  awayScore: number;
  quarter: number; // 1..4, 5+ for OT
  clockSec: number;
  quarterScores: { home: number[]; away: number[] };
  homeBox: Record<string, PlayerBoxScore>;
  awayBox: Record<string, PlayerBoxScore>;
  events: PlayEvent[];
  lastEvent: PlayEvent | null;
  halftimeEndsAt: number;
  halftimeReadyIds: string[];
  winnerId?: string;
  mvp?: {
    playerId: string;
    playerName: string;
    teamName: string;
    line: string;
  };
  homeMomentum: number; // -100 to 100
  tacticalNote?: string;
  preMatchEndsAt?: number;
  speed: 1 | 2 | 4;
}

export interface StandingRow {
  managerId: string;
  managerName: string;
  teamName: string;
  color: string;
  initials: string;
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
  tablePoints: number;
}

export interface RoomState {
  code: string;
  phase: RoomPhase;
  settings: RoomSettings;
  managers: Manager[];
  auction: AuctionState;
  schedule: ScheduledMatch[];
  standings: StandingRow[];
  activeMatch: ActiveMatchState | null;
  championId: string | null;
  finalsMvp: {
    playerId: string;
    playerName: string;
    teamName: string;
    line: string;
  } | null;
  serverNow: number;
}

export type ServerMessage =
  | { type: 'room:state'; state: RoomState; youId: string; sessionToken?: string }
  | { type: 'room:error'; message: string }
  | { type: 'room:toast'; message: string; tone?: 'info' | 'success' | 'warn' }
  | { type: 'sound:cue'; cue: 'bid' | 'sold' | 'unsold' | 'tick' | 'bucket' | 'three' | 'buzzer' | 'champion' };

export type ClientMessage =
  | {
      type: 'room:create';
      name: string;
      teamName?: string;
      settings?: Partial<RoomSettings>;
    }
  | {
      type: 'room:join';
      code: string;
      name: string;
      teamName?: string;
      sessionToken?: string;
    }
  | { type: 'room:update_settings'; settings: Partial<RoomSettings> }
  | { type: 'room:add_bot' }
  | { type: 'room:remove_bot'; botId: string }
  | { type: 'room:update_profile'; teamName: string; color?: string }
  | { type: 'auction:start' }
  | { type: 'auction:bid'; amount: number }
  | { type: 'auction:pass' }
  | { type: 'roster:swap'; slotA: Position; slotB: Position }
  | { type: 'roster:ready' }
  | { type: 'tactics:update'; tactics: Partial<ManagerTactics> }
  | { type: 'match:start_now' }
  | { type: 'match:set_speed'; speed: 1 | 2 | 4 }
  | { type: 'match:skip' }
  | { type: 'match:halftime_ready' }
  | { type: 'match:next' }
  | { type: 'room:restart' }
  | { type: 'room:leave' };

export const POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export const POSITION_LABELS: Record<Position, { short: string; full: string }> = {
  PG: { short: 'PG', full: 'Armador' },
  SG: { short: 'SG', full: 'Ala-Armador' },
  SF: { short: 'SF', full: 'Ala' },
  PF: { short: 'PF', full: 'Ala-Pivô' },
  C: { short: 'C', full: 'Pivô' },
};
