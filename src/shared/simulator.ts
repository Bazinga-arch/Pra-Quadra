import { ROLE_PLAYER_FALLBACKS } from './players.ts';
import { DEFENSE_SCHEMES, getMatchupAdvantage, TACTICS } from './tactics.ts';
import type {
  ActiveMatchState,
  BasketballPlayer,
  Manager,
  PlayEvent,
  PlayerBoxScore,
  Position,
} from './types.ts';
import { POSITIONS } from './types.ts';

export const QUARTER_SECONDS = 720; // 12-minute NBA quarters
export const OT_SECONDS = 300; // 5-minute overtime

function rand(min = 0, max = 1): number {
  return min + Math.random() * (max - min);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function ensureLineup(manager: Manager): Record<Position, BasketballPlayer> {
  const lineup = {} as Record<Position, BasketballPlayer>;
  for (const pos of POSITIONS) {
    lineup[pos] = manager.roster[pos]?.player ?? ROLE_PLAYER_FALLBACKS[pos];
  }
  return lineup;
}

export function createEmptyBoxScore(manager: Manager): Record<string, PlayerBoxScore> {
  const lineup = ensureLineup(manager);
  const box: Record<string, PlayerBoxScore> = {};
  for (const pos of POSITIONS) {
    const p = lineup[pos];
    box[p.id] = {
      playerId: p.id,
      name: p.name,
      shortName: p.shortName,
      position: pos,
      number: p.number,
      pts: 0,
      reb: 0,
      ast: 0,
      stl: 0,
      blk: 0,
      tov: 0,
      fgm: 0,
      fga: 0,
      tpm: 0,
      tpa: 0,
      ftm: 0,
      fta: 0,
    };
  }
  return box;
}

function weightedPickPlayer(
  lineup: Record<Position, BasketballPlayer>,
  weights: Record<Position, number>
): { pos: Position; player: BasketballPlayer } {
  const total = POSITIONS.reduce((sum, pos) => sum + Math.max(0.1, weights[pos]), 0);
  let r = Math.random() * total;
  for (const pos of POSITIONS) {
    r -= Math.max(0.1, weights[pos]);
    if (r <= 0) {
      return { pos, player: lineup[pos] };
    }
  }
  return { pos: 'SF', player: lineup.SF };
}

function getAttackWeights(
  lineup: Record<Position, BasketballPlayer>,
  tacticId: Manager['tactics']['tactic'],
  goToSlot: Position
): Record<Position, number> {
  const tactic = TACTICS[tacticId];
  const weights: Record<Position, number> = {
    PG: 1,
    SG: 1.05,
    SF: 1.05,
    PF: 0.95,
    C: 0.9,
  };

  for (const pos of POSITIONS) {
    const p = lineup[pos];
    weights[pos] *= 0.65 + p.attrs.scoring / 110;
    if (tacticId === 'chuva_de_bolas') {
      weights[pos] *= 0.7 + p.attrs.shooting / 115;
    } else if (tacticId === 'garrafao_pesado' && (pos === 'PF' || pos === 'C')) {
      weights[pos] *= 1.55;
    } else if (tacticId === 'pick_and_roll' && (pos === 'PG' || pos === 'C' || pos === 'PF')) {
      weights[pos] *= 1.35;
    } else if (tacticId === 'contra_ataque') {
      weights[pos] *= 0.75 + p.attrs.athleticism / 115;
    }
  }

  weights[goToSlot] *= 1.25 + tactic.isoBoost * 2.1;
  return weights;
}

export function buildMatchTacticalNote(home: Manager, away: Manager): string {
  const adv = getMatchupAdvantage(home.tactics.tactic, away.tactics.tactic);
  const hName = TACTICS[home.tactics.tactic].name;
  const aName = TACTICS[away.tactics.tactic].name;
  if (adv === 'vantagem') {
    return `${home.teamName} leva vantagem tática: ${hName} encaixa bem contra ${aName}.`;
  }
  if (adv === 'desvantagem') {
    return `${away.teamName} leva vantagem tática: ${aName} dificulta o plano de ${hName}.`;
  }
  return `Duelo tático equilibrado entre ${hName} e ${aName}.`;
}

export function simulatePossession(
  state: ActiveMatchState,
  homeManager: Manager,
  awayManager: Manager,
  offenseSide: 'home' | 'away',
  eventSeq: number
): { event: PlayEvent; elapsedSec: number } {
  const offManager = offenseSide === 'home' ? homeManager : awayManager;
  const defManager = offenseSide === 'home' ? awayManager : homeManager;
  const offLineup = ensureLineup(offManager);
  const defLineup = ensureLineup(defManager);
  const offBox = offenseSide === 'home' ? state.homeBox : state.awayBox;
  const defBox = offenseSide === 'home' ? state.awayBox : state.homeBox;

  const offTactic = TACTICS[offManager.tactics.tactic];
  const defTactic = TACTICS[defManager.tactics.tactic];
  const defScheme = DEFENSE_SCHEMES[defManager.tactics.defense];

  const adv = getMatchupAdvantage(offManager.tactics.tactic, defManager.tactics.tactic);
  const matchupEdge = adv === 'vantagem' ? 0.032 : adv === 'desvantagem' ? -0.028 : 0;

  const paceFactor =
    offTactic.paceMod *
    (offManager.tactics.pace === 'rapido' ? 1.07 : offManager.tactics.pace === 'lento' ? 0.93 : 1.0);
  const elapsedSec = clamp(Math.round(rand(12, 20) / paceFactor), 9, 23);

  const avgDef =
    POSITIONS.reduce((sum, pos) => sum + defLineup[pos].attrs.defense, 0) / 5;
  const avgOffPlay =
    POSITIONS.reduce((sum, pos) => sum + offLineup[pos].attrs.playmaking, 0) / 5;

  const weights = getAttackWeights(offLineup, offManager.tactics.tactic, offManager.tactics.goToSlot);
  const { pos: shooterPos, player: shooter } = weightedPickPlayer(offLineup, weights);
  const defender = defLineup[shooterPos];

  // Weighted assister (favoring high-playmaking teammates while spreading touches)
  const assistWeights: Record<Position, number> = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
  for (const pos of POSITIONS) {
    if (pos === shooterPos) {
      assistWeights[pos] = 0;
    } else {
      assistWeights[pos] = Math.pow(Math.max(1, offLineup[pos].attrs.playmaking - 45), 2.1);
    }
  }
  const assister = weightedPickPlayer(offLineup, assistWeights).player;

  const isClutch = state.quarter >= 4 && state.clockSec <= 120 && Math.abs(state.homeScore - state.awayScore) <= 10;
  const clutchBonus =
    isClutch && shooterPos === offManager.tactics.goToSlot && offManager.tactics.tactic === 'bola_no_craque'
      ? 0.06
      : 0;

  const newClock = Math.max(0, state.clockSec - elapsedSec);
  const clockLabel = formatClock(newClock);
  const quarterIdx = state.quarter - 1;
  while (state.quarterScores.home.length <= quarterIdx) {
    state.quarterScores.home.push(0);
    state.quarterScores.away.push(0);
  }

  // Normalize court coordinates: home attacks right (x: 60..97), away attacks left (x: 3..40)
  const attackX = (dx: number) => (offenseSide === 'home' ? 100 - dx : dx);

  // 1) Turnover / Steal check
  const turnoverProb = clamp(
    0.115 * offTactic.turnoverMod +
      defScheme.stealBonus * 0.55 +
      (avgDef - avgOffPlay) * 0.0014,
    0.06,
    0.24
  );

  if (Math.random() < turnoverProb) {
    offBox[shooter.id].tov += 1;
    const isSteal = Math.random() < 0.62;
    let desc = '';
    if (isSteal) {
      const stealer = weightedPickPlayer(defLineup, {
        PG: 1.4,
        SG: 1.3,
        SF: 1.2,
        PF: 0.7,
        C: 0.5,
      }).player;
      defBox[stealer.id].stl += 1;
      desc = pick([
        `${stealer.shortName} antecipa o passe e rouba a bola de ${shooter.shortName}!`,
        `Mãos rápidas! ${stealer.shortName} desarma ${shooter.shortName} na pressão.`,
        `${stealer.shortName} fecha a linha de passe e recupera para o ${defManager.teamName}.`,
      ]);
      state.homeMomentum = clamp(state.homeMomentum + (offenseSide === 'home' ? -12 : 12), -100, 100);
      return {
        elapsedSec,
        event: {
          id: `ev-${eventSeq}`,
          quarter: state.quarter,
          clockSec: newClock,
          clockLabel,
          teamSide: offenseSide === 'home' ? 'away' : 'home',
          teamName: defManager.teamName,
          type: 'steal',
          pointsScored: 0,
          homeScore: state.homeScore,
          awayScore: state.awayScore,
          description: desc,
          actorId: stealer.id,
          actorName: stealer.shortName,
          courtX: attackX(rand(22, 42)),
          courtY: rand(10, 40),
        },
      };
    } else {
      desc = pick([
        `Passe forçado de ${shooter.shortName} sai pela lateral. Posse do ${defManager.teamName}.`,
        `${shooter.shortName} perde o controle da bola no tráfego! Turnover.`,
        `Falta de ataque / violação de passos para o ${offManager.teamName}.`,
      ]);
      return {
        elapsedSec,
        event: {
          id: `ev-${eventSeq}`,
          quarter: state.quarter,
          clockSec: newClock,
          clockLabel,
          teamSide: offenseSide,
          teamName: offManager.teamName,
          type: 'turnover',
          pointsScored: 0,
          homeScore: state.homeScore,
          awayScore: state.awayScore,
          description: desc,
          actorId: shooter.id,
          actorName: shooter.shortName,
          courtX: attackX(rand(18, 36)),
          courtY: rand(8, 42),
        },
      };
    }
  }

  // 2) Shot selection: 3PT vs 2PT
  const shooterThreeBias = (shooter.attrs.shooting - 75) * 0.008;
  const threeProb = clamp(offTactic.threeRate + shooterThreeBias, 0.08, 0.65);
  const isThree = Math.random() < threeProb;

  const sBox = offBox[shooter.id];
  sBox.fga += 1;
  if (isThree) sBox.tpa += 1;

  // Box & 1 locks down the opponent's primary go-to scorer
  const boxAndOnePenalty =
    defScheme.goToPenalty && shooterPos === offManager.tactics.goToSlot
      ? defScheme.goToPenalty
      : 0;

  // Hit chance
  let makeChance = 0;
  if (isThree) {
    makeChance =
      0.23 +
      (shooter.attrs.shooting - 55) * 0.0046 +
      offTactic.threeBonus +
      matchupEdge +
      clutchBonus -
      boxAndOnePenalty -
      defTactic.defenseBonus * 0.7 -
      defScheme.threeDefBonus -
      (defender.attrs.defense - 78) * 0.0014;
    makeChance = clamp(makeChance, 0.2, 0.52);
  } else {
    makeChance =
      0.36 +
      (shooter.attrs.scoring - 60) * 0.0043 +
      (shooter.attrs.athleticism - 70) * 0.0012 +
      offTactic.paintBonus +
      matchupEdge +
      clutchBonus -
      boxAndOnePenalty -
      defTactic.defenseBonus * 0.68 -
      defScheme.paintDefBonus -
      (defender.attrs.defense - 78) * 0.0016;
    makeChance = clamp(makeChance, 0.32, 0.66);
  }

  // 3) Check Block on missed 2PT
  const made = Math.random() < makeChance;

  if (made) {
    const pts = isThree ? 3 : 2;
    sBox.fgm += 1;
    sBox.pts += pts;
    if (isThree) sBox.tpm += 1;

    if (offenseSide === 'home') {
      state.homeScore += pts;
      state.quarterScores.home[quarterIdx] += pts;
      state.homeMomentum = clamp(state.homeMomentum + (isThree ? 16 : 9), -100, 100);
    } else {
      state.awayScore += pts;
      state.quarterScores.away[quarterIdx] += pts;
      state.homeMomentum = clamp(state.homeMomentum - (isThree ? 16 : 9), -100, 100);
    }

    const assistRate = clamp(0.52 + (offTactic.assistBonus ?? 0), 0.35, 0.8);
    const assisted = Math.random() < assistRate;
    if (assisted) {
      offBox[assister.id].ast += 1;
    }

    const dunkBonus = offManager.tactics.tactic === 'showtime' ? 0.2 : 0;
    const isDunk = !isThree && shooter.attrs.athleticism >= 84 && Math.random() < 0.38 + dunkBonus;
    const isAndOne = !isThree && Math.random() < 0.11;
    let bonusFtText = '';
    if (isAndOne) {
      sBox.fta += 1;
      const ftMake = Math.random() < clamp(0.55 + shooter.attrs.shooting * 0.0038, 0.45, 0.94);
      if (ftMake) {
        sBox.ftm += 1;
        sBox.pts += 1;
        if (offenseSide === 'home') {
          state.homeScore += 1;
          state.quarterScores.home[quarterIdx] += 1;
        } else {
          state.awayScore += 1;
          state.quarterScores.away[quarterIdx] += 1;
        }
        bonusFtText = ' E sofreu a falta — converteu o lance livre extra!';
      } else {
        bonusFtText = ' Sofreu a falta, mas desperdiçou o lance livre.';
      }
    }

    let desc = '';
    let courtX = attackX(rand(8, 16));
    let courtY = rand(15, 35);
    let evType: PlayEvent['type'] = isThree ? 'made_3' : isDunk ? 'dunk' : 'made_2';

    if (isThree) {
      const angle = Math.random();
      courtX = angle < 0.35 ? attackX(rand(24, 30)) : attackX(rand(6, 14));
      courtY = angle < 0.35 ? rand(14, 36) : Math.random() < 0.5 ? rand(4, 11) : rand(39, 46);
      desc = assisted
        ? pick([
            `${assister.shortName} encontra ${shooter.shortName} livre... CAIU! Bola de 3 pontos!`,
            `Troca rápida! Passe de ${assister.shortName}, ${shooter.shortName} crava da linha de 3!`,
            `Bomba de longe! ${shooter.shortName} castiga de 3 com passe açucarado de ${assister.shortName}.`,
          ])
        : pick([
            `${shooter.shortName} chama no drible, puxa pra trás... CHUVA DE TRÊS!`,
            `Que frieza de ${shooter.shortName}! Arremesso contestado da linha de três e só rede!`,
            `Da zona morta, ${shooter.shortName} solta a mão e marca mais 3!`,
          ]);
      if (isClutch) desc = `DECISIVO! ${desc}`;
    } else if (isDunk) {
      courtX = attackX(rand(5, 8));
      courtY = rand(23, 27);
      desc = assisted
        ? pick([
            `Ponte aérea! ${assister.shortName} levanta e ${shooter.shortName} afunda com violência!`,
            `${assister.shortName} quebra a defesa e entrega para a enterrada de ${shooter.shortName}!`,
          ])
        : pick([
            `PÔSTER! ${shooter.shortName} ataca o aro e explode na enterrada!`,
            `${shooter.shortName} passa em velocidade e detona o aro com duas mãos!`,
          ]);
    } else {
      courtX = attackX(rand(8, 20));
      courtY = rand(14, 36);
      desc = assisted
        ? pick([
            `Bela conexão: ${assister.shortName} serve ${shooter.shortName}, que finaliza macio.`,
            `${shooter.shortName} recebe no garrafão de ${assister.shortName} e garante dois pontos.`,
          ])
        : pick([
            `${shooter.shortName} gira no poste, tira o marcador e guarda mais dois!`,
            `Meia distância clássica de ${shooter.shortName}! Bola limpa na cesta.`,
            `${shooter.shortName} infiltra pelo corredor e deixa na bandeja!`,
          ]);
    }

    return {
      elapsedSec,
      event: {
        id: `ev-${eventSeq}`,
        quarter: state.quarter,
        clockSec: newClock,
        clockLabel,
        teamSide: offenseSide,
        teamName: offManager.teamName,
        type: evType,
        pointsScored: isAndOne && bonusFtText.includes('converteu') ? pts + 1 : pts,
        homeScore: state.homeScore,
        awayScore: state.awayScore,
        description: desc + bonusFtText,
        actorId: shooter.id,
        actorName: shooter.shortName,
        courtX,
        courtY,
        highlight: isThree || isDunk || isClutch,
      },
    };
  }

  // 4) Missed shot — check foul (FTs), block, or rebound
  const foulProb = isThree ? 0.04 : 0.17 + (offTactic.foulBonus ?? 0);
  if (Math.random() < foulProb) {
    // Undo FGA on shooting foul
    sBox.fga -= 1;
    if (isThree) sBox.tpa -= 1;
    const shots = isThree ? 3 : 2;
    let madeFt = 0;
    const ftPct = clamp(0.54 + shooter.attrs.shooting * 0.004, 0.44, 0.94);
    for (let i = 0; i < shots; i++) {
      sBox.fta += 1;
      if (Math.random() < ftPct) {
        sBox.ftm += 1;
        sBox.pts += 1;
        madeFt += 1;
      }
    }
    if (madeFt > 0) {
      if (offenseSide === 'home') {
        state.homeScore += madeFt;
        state.quarterScores.home[quarterIdx] += madeFt;
      } else {
        state.awayScore += madeFt;
        state.quarterScores.away[quarterIdx] += madeFt;
      }
    }
    return {
      elapsedSec,
      event: {
        id: `ev-${eventSeq}`,
        quarter: state.quarter,
        clockSec: newClock,
        clockLabel,
        teamSide: offenseSide,
        teamName: offManager.teamName,
        type: 'free_throw',
        pointsScored: madeFt,
        homeScore: state.homeScore,
        awayScore: state.awayScore,
        description: `Falta em ${shooter.shortName}! Converteu ${madeFt} de ${shots} na linha do lance livre.`,
        actorId: shooter.id,
        actorName: shooter.shortName,
        courtX: attackX(15),
        courtY: 25,
      },
    };
  }

  const blockChance = !isThree ? clamp((defender.attrs.defense - 68) * 0.0045 + 0.03, 0.02, 0.18) : 0.02;
  if (Math.random() < blockChance) {
    const blocker = weightedPickPlayer(defLineup, {
      PG: 0.25,
      SG: 0.5,
      SF: 0.9,
      PF: 1.5,
      C: 2.0,
    }).player;
    defBox[blocker.id].blk += 1;
    defBox[blocker.id].reb += 1;
    state.homeMomentum = clamp(state.homeMomentum + (offenseSide === 'home' ? -10 : 10), -100, 100);
    return {
      elapsedSec,
      event: {
        id: `ev-${eventSeq}`,
        quarter: state.quarter,
        clockSec: newClock,
        clockLabel,
        teamSide: offenseSide === 'home' ? 'away' : 'home',
        teamName: defManager.teamName,
        type: 'block',
        pointsScored: 0,
        homeScore: state.homeScore,
        awayScore: state.awayScore,
        description: `TOCO MONSTRUOSO! ${blocker.shortName} nega a cesta de ${shooter.shortName}!`,
        actorId: blocker.id,
        actorName: blocker.shortName,
        courtX: attackX(rand(6, 12)),
        courtY: rand(18, 32),
        highlight: true,
      },
    };
  }

  // Rebound assignment
  const offRebProb = clamp(
    0.22 + offTactic.reboundBonus - defScheme.reboundPenalty * 0.5,
    0.12,
    0.34
  );
  const rebByOff = Math.random() < offRebProb;
  const rebLineup = rebByOff ? offLineup : defLineup;
  const rebBox = rebByOff ? offBox : defBox;
  const rebounder = weightedPickPlayer(rebLineup, {
    PG: 0.45,
    SG: 0.55,
    SF: 0.95,
    PF: 1.65,
    C: 2.1,
  }).player;
  rebBox[rebounder.id].reb += 1;

  const desc = isThree
    ? `${shooter.shortName} arrisca de 3 pontos... bate no aro e sai. Rebote de ${rebounder.shortName}.`
    : `${shooter.shortName} força a infiltração mas erra o arremesso. ${rebounder.shortName} sobe e fica com o rebote.`;

  return {
    elapsedSec,
    event: {
      id: `ev-${eventSeq}`,
      quarter: state.quarter,
      clockSec: newClock,
      clockLabel,
      teamSide: offenseSide,
      teamName: offManager.teamName,
      type: 'miss',
      pointsScored: 0,
      homeScore: state.homeScore,
      awayScore: state.awayScore,
      description: desc,
      actorId: shooter.id,
      actorName: shooter.shortName,
      courtX: isThree ? attackX(rand(22, 30)) : attackX(rand(8, 19)),
      courtY: rand(9, 41),
    },
  };
}

export function computeMatchMvp(state: ActiveMatchState): ActiveMatchState['mvp'] {
  const winningSide = state.homeScore >= state.awayScore ? 'home' : 'away';
  const box = winningSide === 'home' ? state.homeBox : state.awayBox;
  const teamName = winningSide === 'home' ? state.homeName : state.awayName;

  let best: PlayerBoxScore | null = null;
  let bestScore = -1;
  for (const row of Object.values(box)) {
    const score =
      row.pts * 1.0 + row.reb * 1.2 + row.ast * 1.45 + row.stl * 2.0 + row.blk * 1.8 - row.tov * 0.9;
    if (score > bestScore) {
      bestScore = score;
      best = row;
    }
  }
  if (!best) return undefined;

  return {
    playerId: best.playerId,
    playerName: best.name,
    teamName,
    line: `${best.pts} PTS · ${best.reb} REB · ${best.ast} AST`,
  };
}

export function createInitialActiveMatch(
  matchId: string,
  roundLabel: string,
  isFinal: boolean,
  home: Manager,
  away: Manager,
  speed: 1 | 2 | 4
): ActiveMatchState {
  return {
    matchId,
    roundLabel,
    isFinal,
    homeId: home.id,
    awayId: away.id,
    homeName: home.teamName,
    awayName: away.teamName,
    homeColor: home.color,
    awayColor: away.color,
    homeTactics: { ...home.tactics },
    awayTactics: { ...away.tactics },
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    clockSec: QUARTER_SECONDS,
    quarterScores: { home: [0], away: [0] },
    homeBox: createEmptyBoxScore(home),
    awayBox: createEmptyBoxScore(away),
    events: [],
    lastEvent: null,
    halftimeEndsAt: 0,
    halftimeReadyIds: [],
    homeMomentum: 0,
    tacticalNote: buildMatchTacticalNote(home, away),
    speed,
  };
}
