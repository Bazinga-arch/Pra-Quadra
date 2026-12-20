import type { DefenseSchemeId, Manager, TacticId } from './types.ts';
import { POSITIONS } from './types.ts';

export interface TacticDefinition {
  id: TacticId;
  name: string;
  shortName: string;
  summary: string;
  strengths: string;
  risks: string;
  beats: TacticId[];
  weakAgainst: TacticId[];
  paceMod: number;         // multiplier on possessions
  threeRate: number;       // 0..1 chance a shot is a 3-pointer
  paintBonus: number;      // boost to 2pt / dunk
  threeBonus: number;      // boost to 3pt
  defenseBonus: number;    // opponent FG penalty
  turnoverMod: number;     // turnover rate multiplier
  reboundBonus: number;    // rebound weight bonus
  isoBoost: number;        // % extra usage to go-to scorer
  foulBonus?: number;      // extra shooting foul chance
  assistBonus?: number;    // extra assist rate
  idealAttrs: ('scoring' | 'shooting' | 'playmaking' | 'defense' | 'rebounding' | 'athleticism')[];
}

export const TACTICS: Record<TacticId, TacticDefinition> = {
  chuva_de_bolas: {
    id: 'chuva_de_bolas',
    name: 'Chuva de Bolas',
    shortName: '3 Pontos',
    summary: 'Espaçamento aberto com arremessos rápidos do perímetro.',
    strengths: 'Alto volume de 3pts · Abre defesas fechadas',
    risks: 'Vulnerável a marcação forte no perímetro',
    beats: ['garrafao_pesado', 'bola_no_craque', 'ataque_no_poste'],
    weakAgainst: ['defesa_asfixiante', 'contra_ataque', 'movimento_de_bola'],
    paceMod: 1.07,
    threeRate: 0.46,
    paintBonus: -0.02,
    threeBonus: 0.055,
    defenseBonus: -0.015,
    turnoverMod: 1.04,
    reboundBonus: -0.03,
    isoBoost: 0,
    idealAttrs: ['shooting', 'playmaking'],
  },
  garrafao_pesado: {
    id: 'garrafao_pesado',
    name: 'Garrafão Pesado',
    shortName: 'Garrafão',
    summary: 'Jogo físico dentro do garrafão explorando pivôs e rebotes.',
    strengths: 'Eficiência perto do aro · Domínio nos rebotes',
    risks: 'Ritmo lento contra times de 3 pontos',
    beats: ['defesa_asfixiante', 'pick_and_roll', 'cinco_abertos'],
    weakAgainst: ['chuva_de_bolas', 'contra_ataque', 'sete_segundos'],
    paceMod: 0.91,
    threeRate: 0.17,
    paintBonus: 0.06,
    threeBonus: -0.03,
    defenseBonus: 0.02,
    turnoverMod: 0.94,
    reboundBonus: 0.11,
    isoBoost: 0.08,
    foulBonus: 0.04,
    idealAttrs: ['rebounding', 'scoring'],
  },
  contra_ataque: {
    id: 'contra_ataque',
    name: 'Contra-Ataque',
    shortName: 'Transição',
    summary: 'Acelera toda posse em transição com enterradas e ritmo alto.',
    strengths: 'Ritmo eletrizante · Pune times pesados',
    risks: 'Mais desperdícios contra defesas organizadas',
    beats: ['chuva_de_bolas', 'garrafao_pesado', 'ataque_no_poste'],
    weakAgainst: ['pick_and_roll', 'defesa_asfixiante', 'movimento_de_bola'],
    paceMod: 1.15,
    threeRate: 0.31,
    paintBonus: 0.04,
    threeBonus: 0.01,
    defenseBonus: -0.01,
    turnoverMod: 1.16,
    reboundBonus: 0.02,
    isoBoost: 0,
    idealAttrs: ['athleticism', 'playmaking'],
  },
  defesa_asfixiante: {
    id: 'defesa_asfixiante',
    name: 'Defesa Asfixiante',
    shortName: 'Defesa',
    summary: 'Trava o placar, força erros e vence no esforço físico.',
    strengths: 'Reduz aproveitamento rival · Mais roubos e tocos',
    risks: 'Ataque menos criativo contra sistemas fluidos',
    beats: ['chuva_de_bolas', 'contra_ataque', 'sete_segundos'],
    weakAgainst: ['garrafao_pesado', 'bola_no_craque', 'triangulo_ofensivo'],
    paceMod: 0.89,
    threeRate: 0.27,
    paintBonus: -0.01,
    threeBonus: -0.01,
    defenseBonus: 0.065,
    turnoverMod: 0.92,
    reboundBonus: 0.06,
    isoBoost: 0,
    idealAttrs: ['defense', 'rebounding'],
  },
  pick_and_roll: {
    id: 'pick_and_roll',
    name: 'Pick & Roll',
    shortName: 'Pick & Roll',
    summary: 'Bloqueio e continuação constante entre armador e garrafão.',
    strengths: 'Equilibrada · Maximiza assistências e infiltrações',
    risks: 'Menos explosiva contra times físicos no poste',
    beats: ['contra_ataque', 'bola_no_craque', 'showtime'],
    weakAgainst: ['garrafao_pesado', 'defesa_asfixiante', 'ataque_no_poste'],
    paceMod: 1.0,
    threeRate: 0.31,
    paintBonus: 0.035,
    threeBonus: 0.02,
    defenseBonus: 0.01,
    turnoverMod: 0.9,
    reboundBonus: 0.03,
    isoBoost: 0.05,
    assistBonus: 0.12,
    idealAttrs: ['playmaking', 'scoring'],
  },
  bola_no_craque: {
    id: 'bola_no_craque',
    name: 'Bola no Craque',
    shortName: 'Iso / Craque',
    summary: 'Concentra as jogadas decisivas no seu principal cestinha.',
    strengths: 'Bônus decisivo no 4º quarto · Poucos turnovers',
    risks: 'Previsível contra equipes de passe coletivo',
    beats: ['defesa_asfixiante', 'cinco_abertos'],
    weakAgainst: ['chuva_de_bolas', 'pick_and_roll', 'movimento_de_bola'],
    paceMod: 0.96,
    threeRate: 0.3,
    paintBonus: 0.02,
    threeBonus: 0.015,
    defenseBonus: 0.005,
    turnoverMod: 0.88,
    reboundBonus: 0,
    isoBoost: 0.3,
    foulBonus: 0.03,
    idealAttrs: ['scoring', 'athleticism'],
  },
  triangulo_ofensivo: {
    id: 'triangulo_ofensivo',
    name: 'Triângulo Ofensivo',
    shortName: 'Triângulo',
    summary: 'Leitura clássica de espaços, cortes e meia distância.',
    strengths: 'Turnovers baixíssimos · Quebra zonas e pressão',
    risks: 'Exige alas e pivôs inteligentes com a bola',
    beats: ['defesa_asfixiante', 'showtime', 'cinco_abertos'],
    weakAgainst: ['sete_segundos', 'movimento_de_bola'],
    paceMod: 0.95,
    threeRate: 0.25,
    paintBonus: 0.045,
    threeBonus: 0.015,
    defenseBonus: 0.025,
    turnoverMod: 0.82,
    reboundBonus: 0.04,
    isoBoost: 0.14,
    assistBonus: 0.08,
    idealAttrs: ['scoring', 'playmaking'],
  },
  sete_segundos: {
    id: 'sete_segundos',
    name: '7 Segundos ou Menos',
    shortName: '7 Segundos',
    summary: 'Arremessa antes da defesa armar, em ritmo frenético.',
    strengths: 'Ataque avassalador · Esmaga times lentos',
    risks: 'Defesa exposta e maior volume de erros',
    beats: ['garrafao_pesado', 'triangulo_ofensivo', 'ataque_no_poste'],
    weakAgainst: ['defesa_asfixiante', 'showtime'],
    paceMod: 1.22,
    threeRate: 0.42,
    paintBonus: 0.03,
    threeBonus: 0.04,
    defenseBonus: -0.03,
    turnoverMod: 1.18,
    reboundBonus: -0.04,
    isoBoost: 0,
    assistBonus: 0.1,
    idealAttrs: ['athleticism', 'shooting'],
  },
  showtime: {
    id: 'showtime',
    name: 'Showtime',
    shortName: 'Showtime',
    summary: 'Correria plástica com passes sem olhar e pontes aéreas.',
    strengths: 'Muitas enterradas e assistências · Transição letal',
    risks: 'Perde força quando obrigado a atacar devagar',
    beats: ['garrafao_pesado', 'sete_segundos', 'cinco_abertos'],
    weakAgainst: ['pick_and_roll', 'triangulo_ofensivo'],
    paceMod: 1.16,
    threeRate: 0.23,
    paintBonus: 0.055,
    threeBonus: 0,
    defenseBonus: 0,
    turnoverMod: 1.1,
    reboundBonus: 0.03,
    isoBoost: 0,
    assistBonus: 0.16,
    idealAttrs: ['playmaking', 'athleticism'],
  },
  cinco_abertos: {
    id: 'cinco_abertos',
    name: '5 Abertos',
    shortName: '5 Abertos',
    summary: 'Todos os cinco abrem o perímetro e criam avenidas pro aro.',
    strengths: 'Espaçamento máximo · Tira pivôs do garrafão',
    risks: 'Desvantagem clara na briga pelos rebotes',
    beats: ['movimento_de_bola', 'ataque_no_poste'],
    weakAgainst: ['garrafao_pesado', 'bola_no_craque', 'triangulo_ofensivo', 'showtime'],
    paceMod: 1.05,
    threeRate: 0.5,
    paintBonus: 0.025,
    threeBonus: 0.048,
    defenseBonus: -0.01,
    turnoverMod: 0.96,
    reboundBonus: -0.08,
    isoBoost: 0.04,
    assistBonus: 0.06,
    idealAttrs: ['shooting', 'playmaking'],
  },
  movimento_de_bola: {
    id: 'movimento_de_bola',
    name: 'Movimento de Bola',
    shortName: 'Coletivo',
    summary: 'Um passe extra sempre busca o arremesso completamente livre.',
    strengths: 'Altíssimo aproveitamento · Defesa equilibrada',
    risks: 'Menos impacto contra times de talento isolado',
    beats: ['chuva_de_bolas', 'contra_ataque', 'bola_no_craque', 'triangulo_ofensivo'],
    weakAgainst: ['cinco_abertos', 'ataque_no_poste'],
    paceMod: 1.01,
    threeRate: 0.36,
    paintBonus: 0.03,
    threeBonus: 0.032,
    defenseBonus: 0.02,
    turnoverMod: 0.85,
    reboundBonus: 0.01,
    isoBoost: -0.05,
    assistBonus: 0.18,
    idealAttrs: ['playmaking', 'shooting'],
  },
  ataque_no_poste: {
    id: 'ataque_no_poste',
    name: 'Post-Up Técnico',
    shortName: 'Post-Up',
    summary: 'Trabalho refinado de costas para a cesta e meia distância.',
    strengths: 'Cava muitas faltas e lances livres · Controle total',
    risks: 'Pode sofrer contra transição muito veloz',
    beats: ['pick_and_roll', 'movimento_de_bola'],
    weakAgainst: ['chuva_de_bolas', 'contra_ataque', 'sete_segundos', 'cinco_abertos'],
    paceMod: 0.92,
    threeRate: 0.2,
    paintBonus: 0.052,
    threeBonus: -0.01,
    defenseBonus: 0.015,
    turnoverMod: 0.9,
    reboundBonus: 0.07,
    isoBoost: 0.16,
    foulBonus: 0.09,
    idealAttrs: ['scoring', 'rebounding'],
  },
};

export const TACTIC_LIST: TacticDefinition[] = Object.values(TACTICS);

export interface DefenseSchemeDefinition {
  id: DefenseSchemeId;
  name: string;
  summary: string;
  threeDefBonus: number;
  paintDefBonus: number;
  stealBonus: number;
  reboundPenalty: number;
  goToPenalty?: number; // extra defense against opponent goToSlot
}

export const DEFENSE_SCHEMES: Record<DefenseSchemeId, DefenseSchemeDefinition> = {
  individual: {
    id: 'individual',
    name: 'Marcação Individual',
    summary: 'Equilibrada no perímetro e no garrafão.',
    threeDefBonus: 0.015,
    paintDefBonus: 0.015,
    stealBonus: 0,
    reboundPenalty: 0,
  },
  zona_2_3: {
    id: 'zona_2_3',
    name: 'Zona 2-3',
    summary: 'Fecha o garrafão, mas cede chutes de fora.',
    threeDefBonus: -0.025,
    paintDefBonus: 0.055,
    stealBonus: -0.01,
    reboundPenalty: -0.02,
  },
  pressao_alta: {
    id: 'pressao_alta',
    name: 'Pressão Quadra Toda',
    summary: 'Força roubos e erros, com mais espaço atrás.',
    threeDefBonus: -0.01,
    paintDefBonus: -0.015,
    stealBonus: 0.045,
    reboundPenalty: 0.03,
  },
  box_and_one: {
    id: 'box_and_one',
    name: 'Box & 1 (Trava o Craque)',
    summary: 'Marcação dobrada no cestinha principal rival.',
    threeDefBonus: -0.012,
    paintDefBonus: 0.01,
    stealBonus: 0.01,
    reboundPenalty: 0.01,
    goToPenalty: 0.065,
  },
  troca_total: {
    id: 'troca_total',
    name: 'Troca Total (Switch All)',
    summary: 'Anula chutes de 3 e Pick & Roll; sofre contra pivôs pesados.',
    threeDefBonus: 0.042,
    paintDefBonus: -0.018,
    stealBonus: 0.015,
    reboundPenalty: 0.025,
  },
};

export const DEFENSE_SCHEME_LIST: DefenseSchemeDefinition[] = Object.values(DEFENSE_SCHEMES);

export function getRosterSynergyScore(manager: Manager, tacticId: TacticId): number {
  const tactic = TACTICS[tacticId];
  const entries = POSITIONS.map((slot) => manager.roster[slot]).filter(Boolean);
  if (entries.length === 0) return 0;

  let total = 0;
  for (const entry of entries) {
    const attrs = entry!.player.attrs;
    const sum = tactic.idealAttrs.reduce((acc, key) => acc + attrs[key], 0);
    total += sum / tactic.idealAttrs.length;
  }
  return Math.round(total / entries.length);
}

export function getBestTacticForManager(manager: Manager): TacticId {
  let best: TacticId = 'pick_and_roll';
  let bestScore = -1;
  for (const def of TACTIC_LIST) {
    const score = getRosterSynergyScore(manager, def.id);
    if (score > bestScore) {
      bestScore = score;
      best = def.id;
    }
  }
  return best;
}

export function getMatchupAdvantage(mine: TacticId, opponent: TacticId): 'vantagem' | 'desvantagem' | 'neutro' {
  const myDef = TACTICS[mine];
  if (myDef.beats.includes(opponent)) return 'vantagem';
  if (myDef.weakAgainst.includes(opponent)) return 'desvantagem';
  return 'neutro';
}
