import type { BasketballPlayer, PlayerPool, Position } from './types.ts';

export interface PoolOption {
  id: PlayerPool;
  label: string;
  shortLabel: string;
  years: string;
  description: string;
}

export const POOL_OPTIONS: PoolOption[] = [
  {
    id: 'mixed',
    label: 'Misto',
    shortLabel: 'Misto',
    years: 'Todas as eras',
    description: 'Lendas históricas e craques atuais juntos.',
  },
  {
    id: 'legends',
    label: 'Lendas',
    shortLabel: 'Lendas',
    years: 'Clássicos',
    description: 'Ícones consagrados da história da NBA.',
  },
  {
    id: 'current',
    label: 'Atuais',
    shortLabel: 'Atuais',
    years: 'Atualidade',
    description: 'Os maiores nomes em atividade hoje.',
  },
  {
    id: 'era_steph',
    label: 'Era Steph',
    shortLabel: 'Era Steph',
    years: '2015–2025',
    description: 'A revolução das bolas de 3 pontos.',
  },
  {
    id: 'era_lebron',
    label: 'Era LeBron',
    shortLabel: 'Era LeBron',
    years: '2008–2018',
    description: 'Super times, física e duelos nas Finais.',
  },
  {
    id: 'era_kobe',
    label: 'Era Kobe',
    shortLabel: 'Era Kobe',
    years: '2000–2010',
    description: 'Defesa dura, meia distância e Mamba Mentality.',
  },
  {
    id: 'era_jordan',
    label: 'Era Jordan',
    shortLabel: 'Era Jordan',
    years: '1988–1998',
    description: 'Pivôs gigantes e o domínio absoluto dos Bulls.',
  },
  {
    id: 'era_magic_bird',
    label: 'Era Magic x Bird',
    shortLabel: 'Magic x Bird',
    years: '1979–1989',
    description: 'Showtime, Celtics e o nascimento da NBA moderna.',
  },
];

export const POOL_MAP: Record<PlayerPool, PoolOption> = Object.fromEntries(
  POOL_OPTIONS.map((o) => [o.id, o])
) as Record<PlayerPool, PoolOption>;

function makePlayer(
  id: string,
  name: string,
  shortName: string,
  number: string,
  teamCode: string,
  teamName: string,
  teamColor: string,
  era: 'legend' | 'current',
  position: Position,
  overall: number,
  height: string,
  country: string,
  signature: string,
  attrs: BasketballPlayer['attrs'],
  secondaryPosition?: Position
): BasketballPlayer {
  const tier: BasketballPlayer['tier'] =
    overall >= 96 ? 'ouro' : overall >= 92 ? 'elite' : overall >= 87 ? 'craque' : 'apoio';

  const baseValue =
    overall >= 98
      ? 36
      : overall >= 96
        ? 30
        : overall >= 94
          ? 26
          : overall >= 92
            ? 22
            : overall >= 90
              ? 18
              : overall >= 88
                ? 15
                : overall >= 85
                  ? 11
                  : 7;

  return {
    id,
    name,
    shortName,
    number,
    teamCode,
    teamName,
    teamColor,
    era,
    position,
    secondaryPosition,
    overall,
    baseValue,
    height,
    country,
    signature,
    tier,
    attrs,
  };
}

export const ALL_PLAYERS: BasketballPlayer[] = [
  // ==================== LENDAS (CLÁSSICAS) ====================
  // PG Legends
  makePlayer('magic', 'Magic Johnson', 'Magic', '32', 'LAL', 'Lakers', '#D9A441', 'legend', 'PG', 97, '2,06m', 'EUA', 'Showtime', { scoring: 89, shooting: 79, playmaking: 99, defense: 80, rebounding: 82, athleticism: 88 }, 'SF'),
  makePlayer('stockton', 'John Stockton', 'Stockton', '12', 'UTA', 'Jazz', '#5B7FA6', 'legend', 'PG', 92, '1,85m', 'EUA', 'Pick & Roll', { scoring: 81, shooting: 84, playmaking: 99, defense: 88, rebounding: 56, athleticism: 78 }),
  makePlayer('isiah', 'Isiah Thomas', 'Isiah', '11', 'DET', 'Pistons', '#C44536', 'legend', 'PG', 91, '1,85m', 'EUA', 'Bandeja acrobática', { scoring: 88, shooting: 80, playmaking: 94, defense: 83, rebounding: 55, athleticism: 88 }),
  makePlayer('nash', 'Steve Nash', 'Nash', '13', 'PHX', 'Suns', '#E86A24', 'legend', 'PG', 92, '1,91m', 'Canadá', '7 Segundos', { scoring: 84, shooting: 95, playmaking: 98, defense: 66, rebounding: 52, athleticism: 78 }),
  makePlayer('kidd', 'Jason Kidd', 'Kidd', '5', 'NJN', 'Nets', '#7A8CA3', 'legend', 'PG', 90, '1,93m', 'EUA', 'Triplo-duplo', { scoring: 79, shooting: 78, playmaking: 97, defense: 90, rebounding: 78, athleticism: 86 }),
  makePlayer('payton', 'Gary Payton', 'Payton', '20', 'SEA', 'Supersonics', '#2E7D5B', 'legend', 'PG', 90, '1,93m', 'EUA', 'The Glove', { scoring: 84, shooting: 76, playmaking: 90, defense: 97, rebounding: 62, athleticism: 87 }),
  makePlayer('parker', 'Tony Parker', 'Parker', '9', 'SAS', 'Spurs', '#9AA4B2', 'legend', 'PG', 88, '1,88m', 'França', 'Floater', { scoring: 86, shooting: 78, playmaking: 88, defense: 74, rebounding: 50, athleticism: 90 }),
  makePlayer('cp3', 'Chris Paul', 'Chris Paul', '3', 'LAC', 'Clippers', '#4E79A7', 'legend', 'PG', 92, '1,83m', 'EUA', 'Deus dos pontos', { scoring: 85, shooting: 88, playmaking: 98, defense: 91, rebounding: 60, athleticism: 84 }),
  makePlayer('drose', 'Derrick Rose (2011)', 'D. Rose', '1', 'CHI', 'Bulls', '#CE3B3B', 'legend', 'PG', 92, '1,91m', 'EUA', 'MVP explosivo', { scoring: 91, shooting: 78, playmaking: 89, defense: 76, rebounding: 58, athleticism: 99 }),
  makePlayer('westbrook', 'Russell Westbrook', 'Westbrook', '0', 'OKC', 'Thunder', '#4E79A7', 'legend', 'PG', 92, '1,91m', 'EUA', 'Triplo-duplo MVP', { scoring: 91, shooting: 75, playmaking: 93, defense: 77, rebounding: 82, athleticism: 99 }),
  makePlayer('rondo', 'Rajon Rondo', 'Rondo', '9', 'BOS', 'Celtics', '#2D8A57', 'legend', 'PG', 87, '1,85m', 'EUA', 'Leitura pura', { scoring: 75, shooting: 66, playmaking: 96, defense: 89, rebounding: 68, athleticism: 85 }),
  makePlayer('penny', 'Penny Hardaway', 'Penny', '1', 'ORL', 'Magic', '#3B82A6', 'legend', 'PG', 90, '2,01m', 'EUA', 'Elegância rara', { scoring: 87, shooting: 82, playmaking: 91, defense: 80, rebounding: 68, athleticism: 92 }, 'SG'),
  makePlayer('timhardaway', 'Tim Hardaway', 'T. Hardaway', '10', 'MIA', 'Heat', '#B8333D', 'legend', 'PG', 88, '1,83m', 'EUA', 'Killer Crossover', { scoring: 86, shooting: 84, playmaking: 90, defense: 78, rebounding: 52, athleticism: 88 }),
  makePlayer('billups', 'Chauncey Billups', 'Billups', '1', 'DET', 'Pistons', '#C44536', 'legend', 'PG', 88, '1,91m', 'EUA', 'Mr. Big Shot', { scoring: 84, shooting: 88, playmaking: 87, defense: 84, rebounding: 56, athleticism: 80 }),
  makePlayer('djohnson', 'Dennis Johnson', 'D. Johnson', '3', 'BOS', 'Celtics', '#2D8A57', 'legend', 'PG', 87, '1,93m', 'EUA', 'Defesa clutch', { scoring: 80, shooting: 74, playmaking: 85, defense: 93, rebounding: 62, athleticism: 84 }, 'SG'),
  makePlayer('fatlever', 'Fat Lever', 'Fat Lever', '12', 'DEN', 'Nuggets', '#5B7FA6', 'legend', 'PG', 86, '1,91m', 'EUA', 'Roubos e rebotes', { scoring: 80, shooting: 74, playmaking: 88, defense: 87, rebounding: 79, athleticism: 85 }),
  makePlayer('arenas', 'Gilbert Arenas', 'Arenas', '0', 'WAS', 'Wizards', '#4E79A7', 'legend', 'PG', 88, '1,93m', 'EUA', 'Agente Zero', { scoring: 91, shooting: 87, playmaking: 83, defense: 71, rebounding: 56, athleticism: 88 }),
  makePlayer('lillard', 'Damian Lillard', 'Lillard', '0', 'POR', 'Blazers', '#CE3B3B', 'current', 'PG', 91, '1,88m', 'EUA', 'Dame Time', { scoring: 92, shooting: 95, playmaking: 88, defense: 70, rebounding: 56, athleticism: 86 }),

  // SG Legends
  makePlayer('jordan', 'Michael Jordan', 'Jordan', '23', 'CHI', 'Bulls', '#CE3B3B', 'legend', 'SG', 99, '1,98m', 'EUA', 'Fadeaway', { scoring: 99, shooting: 87, playmaking: 87, defense: 96, rebounding: 72, athleticism: 98 }, 'SF'),
  makePlayer('kobe', 'Kobe Bryant', 'Kobe', '24', 'LAL', 'Lakers', '#D9A441', 'legend', 'SG', 96, '1,98m', 'EUA', 'Mamba Mentality', { scoring: 97, shooting: 88, playmaking: 83, defense: 91, rebounding: 67, athleticism: 93 }, 'SF'),
  makePlayer('wade', 'Dwyane Wade', 'Wade', '3', 'MIA', 'Heat', '#B8333D', 'legend', 'SG', 93, '1,93m', 'EUA', 'Infiltração Flash', { scoring: 93, shooting: 78, playmaking: 86, defense: 89, rebounding: 66, athleticism: 96 }, 'PG'),
  makePlayer('iverson', 'Allen Iverson', 'Iverson', '3', 'PHI', 'Sixers', '#4E79A7', 'legend', 'SG', 92, '1,83m', 'EUA', 'Crossover', { scoring: 94, shooting: 80, playmaking: 86, defense: 78, rebounding: 50, athleticism: 95 }, 'PG'),
  makePlayer('rayallen', 'Ray Allen', 'Ray Allen', '20', 'BOS', 'Celtics', '#2D8A57', 'legend', 'SG', 89, '1,96m', 'EUA', 'Bola de 3 fria', { scoring: 88, shooting: 98, playmaking: 76, defense: 77, rebounding: 60, athleticism: 84 }),
  makePlayer('ginobili', 'Manu Ginóbili', 'Ginóbili', '20', 'SAS', 'Spurs', '#9AA4B2', 'legend', 'SG', 88, '1,98m', 'Argentina', 'Eurostep', { scoring: 86, shooting: 85, playmaking: 88, defense: 84, rebounding: 62, athleticism: 84 }),
  makePlayer('tmac', 'Tracy McGrady', 'T-Mac', '1', 'ORL', 'Magic', '#3B82A6', 'legend', 'SG', 91, '2,03m', 'EUA', 'Pull-up mortal', { scoring: 94, shooting: 86, playmaking: 84, defense: 76, rebounding: 70, athleticism: 93 }, 'SF'),
  makePlayer('harden', 'James Harden', 'Harden', '13', 'HOU', 'Rockets', '#C44536', 'legend', 'SG', 93, '1,96m', 'EUA', 'Step-back de 3', { scoring: 95, shooting: 92, playmaking: 95, defense: 72, rebounding: 72, athleticism: 82 }, 'PG'),
  makePlayer('klay', 'Klay Thompson', 'Klay', '11', 'GSW', 'Warriors', '#D9A441', 'current', 'SG', 89, '1,98m', 'EUA', 'Catch & Shoot', { scoring: 87, shooting: 98, playmaking: 70, defense: 87, rebounding: 56, athleticism: 80 }),
  makePlayer('reggie', 'Reggie Miller', 'Reggie', '31', 'IND', 'Pacers', '#D9A441', 'legend', 'SG', 90, '2,01m', 'EUA', 'Killer nos playoffs', { scoring: 89, shooting: 96, playmaking: 74, defense: 77, rebounding: 55, athleticism: 80 }),
  makePlayer('drexler', 'Clyde Drexler', 'Drexler', '22', 'POR', 'Blazers', '#CE3B3B', 'legend', 'SG', 91, '2,01m', 'EUA', 'Clyde the Glide', { scoring: 90, shooting: 79, playmaking: 84, defense: 84, rebounding: 72, athleticism: 96 }, 'SF'),
  makePlayer('vince', 'Vince Carter', 'V. Carter', '15', 'TOR', 'Raptors', '#7B6CA8', 'legend', 'SG', 90, '1,98m', 'EUA', 'Rei da enterrada', { scoring: 90, shooting: 86, playmaking: 78, defense: 76, rebounding: 68, athleticism: 99 }, 'SF'),
  makePlayer('dumars', 'Joe Dumars', 'Dumars', '4', 'DET', 'Pistons', '#C44536', 'legend', 'SG', 88, '1,91m', 'EUA', 'Bad Boy técnico', { scoring: 85, shooting: 86, playmaking: 83, defense: 93, rebounding: 52, athleticism: 83 }, 'PG'),
  makePlayer('gervin', 'George Gervin', 'Gervin', '44', 'SAS', 'Spurs', '#9AA4B2', 'legend', 'SG', 91, '2,01m', 'EUA', 'Finger Roll', { scoring: 96, shooting: 82, playmaking: 74, defense: 72, rebounding: 64, athleticism: 88 }, 'SF'),
  makePlayer('moncrief', 'Sidney Moncrief', 'Moncrief', '4', 'MIL', 'Bucks', '#2E7D5B', 'legend', 'SG', 88, '1,91m', 'EUA', 'DPOY do perímetro', { scoring: 84, shooting: 74, playmaking: 80, defense: 95, rebounding: 64, athleticism: 88 }),
  makePlayer('richmond', 'Mitch Richmond', 'Richmond', '2', 'SAC', 'Kings', '#7B6CA8', 'legend', 'SG', 87, '1,96m', 'EUA', 'The Rock', { scoring: 89, shooting: 88, playmaking: 78, defense: 79, rebounding: 60, athleticism: 82 }),

  // SF Legends
  makePlayer('lebron_prime', 'LeBron James (2013)', 'LeBron \'13', '6', 'MIA', 'Heat', '#C44536', 'legend', 'SF', 98, '2,06m', 'EUA', 'Força e visão', { scoring: 96, shooting: 86, playmaking: 95, defense: 94, rebounding: 84, athleticism: 99 }, 'PF'),
  makePlayer('bird', 'Larry Bird', 'Bird', '33', 'BOS', 'Celtics', '#2D8A57', 'legend', 'SF', 96, '2,06m', 'EUA', 'Clutch de 3pts', { scoring: 95, shooting: 96, playmaking: 92, defense: 82, rebounding: 86, athleticism: 76 }, 'PF'),
  makePlayer('pippen', 'Scottie Pippen', 'Pippen', '33', 'CHI', 'Bulls', '#CE3B3B', 'legend', 'SF', 92, '2,03m', 'EUA', 'Defesa total', { scoring: 84, shooting: 79, playmaking: 88, defense: 98, rebounding: 79, athleticism: 91 }, 'SG'),
  makePlayer('erving', 'Julius Erving', 'Dr. J', '6', 'PHI', 'Sixers', '#4E79A7', 'legend', 'SF', 92, '2,01m', 'EUA', 'Enterrada artística', { scoring: 92, shooting: 76, playmaking: 80, defense: 82, rebounding: 78, athleticism: 97 }),
  makePlayer('carmelo', 'Carmelo Anthony', 'Melo', '7', 'NYK', 'Knicks', '#E86A24', 'legend', 'SF', 89, '2,01m', 'EUA', 'Jab step', { scoring: 93, shooting: 85, playmaking: 72, defense: 72, rebounding: 76, athleticism: 83 }, 'PF'),
  makePlayer('pierce', 'Paul Pierce', 'Pierce', '34', 'BOS', 'Celtics', '#2D8A57', 'legend', 'SF', 89, '2,01m', 'EUA', 'The Truth', { scoring: 90, shooting: 86, playmaking: 78, defense: 80, rebounding: 72, athleticism: 78 }),
  makePlayer('wilkins', 'Dominique Wilkins', 'Dominique', '21', 'ATL', 'Hawks', '#C44536', 'legend', 'SF', 89, '2,03m', 'EUA', 'Ponte aérea', { scoring: 92, shooting: 75, playmaking: 70, defense: 74, rebounding: 75, athleticism: 98 }),
  makePlayer('granthill', 'Grant Hill', 'G. Hill', '33', 'DET', 'Pistons', '#C44536', 'legend', 'SF', 90, '2,03m', 'EUA', 'Point-forward', { scoring: 87, shooting: 78, playmaking: 89, defense: 83, rebounding: 76, athleticism: 92 }, 'SG'),
  makePlayer('mullin', 'Chris Mullin', 'Mullin', '17', 'GSW', 'Warriors', '#D9A441', 'legend', 'SF', 88, '1,98m', 'EUA', 'Mão de ouro', { scoring: 88, shooting: 95, playmaking: 79, defense: 76, rebounding: 60, athleticism: 72 }),
  makePlayer('worthy', 'James Worthy', 'Worthy', '42', 'LAL', 'Lakers', '#D9A441', 'legend', 'SF', 89, '2,06m', 'EUA', 'Big Game James', { scoring: 89, shooting: 76, playmaking: 76, defense: 82, rebounding: 72, athleticism: 91 }, 'PF'),
  makePlayer('english', 'Alex English', 'English', '2', 'DEN', 'Nuggets', '#5B7FA6', 'legend', 'SF', 89, '2,01m', 'EUA', 'Cestinha dos anos 80', { scoring: 94, shooting: 82, playmaking: 76, defense: 72, rebounding: 68, athleticism: 83 }),
  makePlayer('marion', 'Shawn Marion', 'Marion', '31', 'PHX', 'Suns', '#E86A24', 'legend', 'SF', 87, '2,01m', 'EUA', 'The Matrix', { scoring: 82, shooting: 78, playmaking: 70, defense: 92, rebounding: 86, athleticism: 94 }, 'PF'),
  makePlayer('peja', 'Peja Stojaković', 'Peja', '16', 'SAC', 'Kings', '#7B6CA8', 'legend', 'SF', 86, '2,08m', 'Sérvia', 'Sniper europeu', { scoring: 85, shooting: 96, playmaking: 70, defense: 70, rebounding: 62, athleticism: 70 }),

  // PF Legends
  makePlayer('duncan', 'Tim Duncan', 'Duncan', '21', 'SAS', 'Spurs', '#9AA4B2', 'legend', 'PF', 96, '2,11m', 'Ilhas Virgens', 'Tabela perfeita', { scoring: 91, shooting: 78, playmaking: 79, defense: 96, rebounding: 95, athleticism: 80 }, 'C'),
  makePlayer('kg', 'Kevin Garnett', 'Garnett', '21', 'MIN', 'Timberwolves', '#4E79A7', 'legend', 'PF', 94, '2,11m', 'EUA', 'Intensidade máxima', { scoring: 89, shooting: 82, playmaking: 82, defense: 97, rebounding: 93, athleticism: 90 }, 'C'),
  makePlayer('dirk', 'Dirk Nowitzki', 'Dirk', '41', 'DAL', 'Mavericks', '#3B82A6', 'legend', 'PF', 94, '2,13m', 'Alemanha', 'Fadeaway de 1 perna', { scoring: 95, shooting: 94, playmaking: 74, defense: 76, rebounding: 85, athleticism: 75 }),
  makePlayer('malone', 'Karl Malone', 'Malone', '32', 'UTA', 'Jazz', '#5B7FA6', 'legend', 'PF', 93, '2,06m', 'EUA', 'Força bruta', { scoring: 94, shooting: 78, playmaking: 74, defense: 86, rebounding: 91, athleticism: 88 }),
  makePlayer('barkley', 'Charles Barkley', 'Barkley', '34', 'PHX', 'Suns', '#E86A24', 'legend', 'PF', 93, '1,98m', 'EUA', 'Rebote e transição', { scoring: 92, shooting: 73, playmaking: 79, defense: 79, rebounding: 96, athleticism: 90 }),
  makePlayer('rodman', 'Dennis Rodman', 'Rodman', '91', 'CHI', 'Bulls', '#CE3B3B', 'legend', 'PF', 88, '2,01m', 'EUA', 'Rei dos rebotes', { scoring: 62, shooting: 52, playmaking: 68, defense: 98, rebounding: 99, athleticism: 90 }),
  makePlayer('pau', 'Pau Gasol', 'Pau Gasol', '16', 'LAL', 'Lakers', '#D9A441', 'legend', 'PF', 88, '2,13m', 'Espanha', 'Post-up técnico', { scoring: 86, shooting: 80, playmaking: 82, defense: 84, rebounding: 89, athleticism: 74 }, 'C'),
  makePlayer('mchale', 'Kevin McHale', 'McHale', '32', 'BOS', 'Celtics', '#2D8A57', 'legend', 'PF', 91, '2,08m', 'EUA', 'Mestre do poste baixo', { scoring: 92, shooting: 76, playmaking: 66, defense: 87, rebounding: 88, athleticism: 78 }),
  makePlayer('bosh', 'Chris Bosh', 'Bosh', '1', 'MIA', 'Heat', '#B8333D', 'legend', 'PF', 88, '2,11m', 'EUA', 'Mid-range e defesa', { scoring: 87, shooting: 83, playmaking: 72, defense: 85, rebounding: 86, athleticism: 83 }, 'C'),
  makePlayer('draymond', 'Draymond Green', 'Draymond', '23', 'GSW', 'Warriors', '#D9A441', 'current', 'PF', 87, '1,98m', 'EUA', 'Cérebro defensivo', { scoring: 68, shooting: 71, playmaking: 89, defense: 97, rebounding: 83, athleticism: 84 }, 'C'),
  makePlayer('blake', 'Blake Griffin', 'B. Griffin', '32', 'LAC', 'Clippers', '#4E79A7', 'legend', 'PF', 88, '2,06m', 'EUA', 'Lob City', { scoring: 88, shooting: 74, playmaking: 80, defense: 74, rebounding: 85, athleticism: 96 }),
  makePlayer('kemp', 'Shawn Kemp', 'Kemp', '40', 'SEA', 'Supersonics', '#2E7D5B', 'legend', 'PF', 88, '2,08m', 'EUA', 'Reign Man', { scoring: 87, shooting: 68, playmaking: 68, defense: 84, rebounding: 90, athleticism: 98 }),
  makePlayer('webber', 'Chris Webber', 'C-Webb', '4', 'SAC', 'Kings', '#7B6CA8', 'legend', 'PF', 89, '2,08m', 'EUA', 'Passe no poste alto', { scoring: 88, shooting: 76, playmaking: 87, defense: 80, rebounding: 89, athleticism: 86 }, 'C'),
  makePlayer('amare', 'Amar\'e Stoudemire', 'Stoudemire', '1', 'PHX', 'Suns', '#E86A24', 'legend', 'PF', 88, '2,08m', 'EUA', 'Enterrada no pick', { scoring: 91, shooting: 74, playmaking: 64, defense: 72, rebounding: 84, athleticism: 96 }, 'C'),
  makePlayer('klove', 'Kevin Love', 'K. Love', '0', 'CLE', 'Cavaliers', '#B8333D', 'legend', 'PF', 86, '2,03m', 'EUA', 'Outlet pass e 3PT', { scoring: 84, shooting: 89, playmaking: 78, defense: 70, rebounding: 93, athleticism: 72 }),

  // C Legends
  makePlayer('kareem', 'Kareem Abdul-Jabbar', 'Kareem', '33', 'LAL', 'Lakers', '#D9A441', 'legend', 'C', 97, '2,18m', 'EUA', 'Gancho celeste', { scoring: 97, shooting: 78, playmaking: 78, defense: 93, rebounding: 95, athleticism: 85 }),
  makePlayer('shaq', 'Shaquille O\'Neal', 'Shaq', '34', 'LAL', 'Lakers', '#D9A441', 'legend', 'C', 97, '2,16m', 'EUA', 'Domínio no garrafão', { scoring: 98, shooting: 45, playmaking: 74, defense: 90, rebounding: 97, athleticism: 92 }),
  makePlayer('hakeem', 'Hakeem Olajuwon', 'Hakeem', '34', 'HOU', 'Rockets', '#C44536', 'legend', 'C', 96, '2,13m', 'Nigéria', 'Dream Shake', { scoring: 94, shooting: 76, playmaking: 75, defense: 99, rebounding: 95, athleticism: 88 }),
  makePlayer('billrussell', 'Bill Russell', 'Russell', '6', 'BOS', 'Celtics', '#2D8A57', 'legend', 'C', 95, '2,08m', 'EUA', 'Muralha de tocos', { scoring: 78, shooting: 55, playmaking: 80, defense: 99, rebounding: 99, athleticism: 92 }),
  makePlayer('wilt', 'Wilt Chamberlain', 'Wilt', '13', 'PHI', 'Sixers', '#4E79A7', 'legend', 'C', 96, '2,16m', 'EUA', '100 Pontos', { scoring: 99, shooting: 52, playmaking: 76, defense: 91, rebounding: 99, athleticism: 97 }),
  makePlayer('robinson', 'David Robinson', 'Robinson', '50', 'SAS', 'Spurs', '#9AA4B2', 'legend', 'C', 93, '2,16m', 'EUA', 'Almirante', { scoring: 90, shooting: 74, playmaking: 72, defense: 95, rebounding: 92, athleticism: 92 }),
  makePlayer('ewing', 'Patrick Ewing', 'Ewing', '33', 'NYK', 'Knicks', '#E86A24', 'legend', 'C', 90, '2,13m', 'Jamaica', 'Meia distância', { scoring: 89, shooting: 76, playmaking: 66, defense: 91, rebounding: 90, athleticism: 80 }),
  makePlayer('moses', 'Moses Malone', 'M. Malone', '2', 'PHI', 'Sixers', '#4E79A7', 'legend', 'C', 93, '2,08m', 'EUA', 'Fo, Fo, Fo', { scoring: 91, shooting: 64, playmaking: 64, defense: 86, rebounding: 98, athleticism: 85 }),
  makePlayer('dwight', 'Dwight Howard (2009)', 'Dwight', '12', 'ORL', 'Magic', '#3B82A6', 'legend', 'C', 91, '2,08m', 'EUA', 'Superman DPOY', { scoring: 86, shooting: 48, playmaking: 60, defense: 97, rebounding: 97, athleticism: 96 }),
  makePlayer('benwallace', 'Ben Wallace', 'B. Wallace', '3', 'DET', 'Pistons', '#C44536', 'legend', 'C', 88, '2,06m', 'EUA', 'Big Ben muralha', { scoring: 62, shooting: 42, playmaking: 62, defense: 99, rebounding: 96, athleticism: 88 }),
  makePlayer('yao', 'Yao Ming', 'Yao Ming', '11', 'HOU', 'Rockets', '#C44536', 'legend', 'C', 89, '2,29m', 'China', 'Gigante técnico', { scoring: 90, shooting: 81, playmaking: 70, defense: 87, rebounding: 89, athleticism: 64 }),
  makePlayer('mutombo', 'Dikembe Mutombo', 'Mutombo', '55', 'DEN', 'Nuggets', '#5B7FA6', 'legend', 'C', 88, '2,18m', 'RD Congo', 'Not in my house', { scoring: 72, shooting: 45, playmaking: 56, defense: 97, rebounding: 94, athleticism: 78 }),
  makePlayer('mourning', 'Alonzo Mourning', 'Mourning', '33', 'MIA', 'Heat', '#B8333D', 'legend', 'C', 89, '2,08m', 'EUA', 'Raça no garrafão', { scoring: 87, shooting: 66, playmaking: 60, defense: 95, rebounding: 89, athleticism: 85 }),
  makePlayer('parish', 'Robert Parish', 'Parish', '00', 'BOS', 'Celtics', '#2D8A57', 'legend', 'C', 88, '2,16m', 'EUA', 'The Chief', { scoring: 85, shooting: 76, playmaking: 66, defense: 86, rebounding: 90, athleticism: 78 }),
  makePlayer('laimbeer', 'Bill Laimbeer', 'Laimbeer', '40', 'DET', 'Pistons', '#C44536', 'legend', 'C', 86, '2,11m', 'EUA', 'Pivô chutador Bad Boy', { scoring: 80, shooting: 86, playmaking: 70, defense: 84, rebounding: 90, athleticism: 62 }),
  makePlayer('marcg', 'Marc Gasol', 'M. Gasol', '33', 'MEM', 'Grizzlies', '#5B7FA6', 'legend', 'C', 87, '2,11m', 'Espanha', 'DPOY e visão', { scoring: 81, shooting: 80, playmaking: 86, defense: 93, rebounding: 85, athleticism: 66 }),

  // ==================== ATUAIS ====================
  // PG Current
  makePlayer('curry', 'Stephen Curry', 'Curry', '30', 'GSW', 'Warriors', '#D9A441', 'current', 'PG', 96, '1,88m', 'EUA', 'Chuva de 3pts', { scoring: 96, shooting: 99, playmaking: 92, defense: 74, rebounding: 62, athleticism: 86 }),
  makePlayer('luka', 'Luka Dončić', 'Luka', '77', 'DAL', 'Mavericks', '#3B82A6', 'current', 'PG', 96, '2,01m', 'Eslovênia', 'Step-back mágico', { scoring: 96, shooting: 91, playmaking: 98, defense: 73, rebounding: 82, athleticism: 77 }, 'SG'),
  makePlayer('sga', 'Shai Gilgeous-Alexander', 'SGA', '2', 'OKC', 'Thunder', '#4E79A7', 'current', 'PG', 95, '1,98m', 'Canadá', 'Meia distância letal', { scoring: 95, shooting: 86, playmaking: 89, defense: 86, rebounding: 65, athleticism: 90 }, 'SG'),
  makePlayer('brunson', 'Jalen Brunson', 'Brunson', '11', 'NYK', 'Knicks', '#E86A24', 'current', 'PG', 90, '1,88m', 'EUA', 'Footwork cirúrgico', { scoring: 92, shooting: 88, playmaking: 88, defense: 71, rebounding: 54, athleticism: 80 }),
  makePlayer('haliburton', 'Tyrese Haliburton', 'Haliburton', '0', 'IND', 'Pacers', '#D9A441', 'current', 'PG', 89, '1,96m', 'EUA', 'Passe relâmpago', { scoring: 83, shooting: 89, playmaking: 96, defense: 72, rebounding: 58, athleticism: 82 }),
  makePlayer('morant', 'Ja Morant', 'Ja Morant', '12', 'MEM', 'Grizzlies', '#5B7FA6', 'current', 'PG', 89, '1,88m', 'EUA', 'Explosão no aro', { scoring: 89, shooting: 76, playmaking: 89, defense: 70, rebounding: 64, athleticism: 98 }),
  makePlayer('fox', 'De\'Aaron Fox', 'Fox', '5', 'SAC', 'Kings', '#7B6CA8', 'current', 'PG', 88, '1,91m', 'EUA', 'Velocidade máxima', { scoring: 88, shooting: 82, playmaking: 85, defense: 78, rebounding: 56, athleticism: 97 }),

  // SG Current
  makePlayer('edwards', 'Anthony Edwards', 'Edwards', '5', 'MIN', 'Timberwolves', '#4E79A7', 'current', 'SG', 93, '1,93m', 'EUA', 'Pôster violento', { scoring: 93, shooting: 87, playmaking: 81, defense: 85, rebounding: 68, athleticism: 97 }, 'SF'),
  makePlayer('booker', 'Devin Booker', 'Booker', '1', 'PHX', 'Suns', '#E86A24', 'current', 'SG', 91, '1,98m', 'EUA', 'Mão quente', { scoring: 93, shooting: 90, playmaking: 85, defense: 75, rebounding: 58, athleticism: 84 }),
  makePlayer('mitchell', 'Donovan Mitchell', 'Mitchell', '45', 'CLE', 'Cavaliers', '#B8333D', 'current', 'SG', 90, '1,91m', 'EUA', 'Arremesso em ritmo', { scoring: 91, shooting: 88, playmaking: 82, defense: 76, rebounding: 56, athleticism: 92 }),
  makePlayer('jaylen', 'Jaylen Brown', 'Brown', '7', 'BOS', 'Celtics', '#2D8A57', 'current', 'SG', 90, '1,98m', 'EUA', 'Two-way explosivo', { scoring: 89, shooting: 83, playmaking: 76, defense: 88, rebounding: 70, athleticism: 94 }, 'SF'),
  makePlayer('kyrie', 'Kyrie Irving', 'Kyrie', '11', 'DAL', 'Mavericks', '#3B82A6', 'current', 'SG', 91, '1,88m', 'Austrália', 'Controle absurdo', { scoring: 93, shooting: 92, playmaking: 87, defense: 72, rebounding: 56, athleticism: 86 }, 'PG'),
  makePlayer('murray', 'Jamal Murray', 'Murray', '27', 'DEN', 'Nuggets', '#D9A441', 'current', 'SG', 87, '1,93m', 'Canadá', 'Playoff Murray', { scoring: 87, shooting: 88, playmaking: 84, defense: 74, rebounding: 58, athleticism: 82 }, 'PG'),
  makePlayer('maxey', 'Tyrese Maxey', 'Maxey', '0', 'PHI', 'Sixers', '#4E79A7', 'current', 'SG', 88, '1,88m', 'EUA', 'Aceleração pura', { scoring: 89, shooting: 88, playmaking: 83, defense: 73, rebounding: 52, athleticism: 94 }, 'PG'),

  // SF Current
  makePlayer('tatum', 'Jayson Tatum', 'Tatum', '0', 'BOS', 'Celtics', '#2D8A57', 'current', 'SF', 94, '2,03m', 'EUA', 'Completo nos 2 lados', { scoring: 93, shooting: 89, playmaking: 84, defense: 86, rebounding: 82, athleticism: 89 }, 'PF'),
  makePlayer('kd', 'Kevin Durant', 'Durant', '35', 'PHX', 'Suns', '#E86A24', 'current', 'SF', 95, '2,11m', 'EUA', 'Indefensável', { scoring: 98, shooting: 96, playmaking: 83, defense: 82, rebounding: 79, athleticism: 85 }, 'PF'),
  makePlayer('lebron', 'LeBron James', 'LeBron', '23', 'LAL', 'Lakers', '#D9A441', 'current', 'SF', 94, '2,06m', 'EUA', 'QI de basquete', { scoring: 92, shooting: 85, playmaking: 95, defense: 83, rebounding: 82, athleticism: 88 }, 'PF'),
  makePlayer('kawhi', 'Kawhi Leonard', 'Kawhi', '2', 'LAC', 'Clippers', '#4E79A7', 'current', 'SF', 92, '2,01m', 'EUA', 'A Garra', { scoring: 91, shooting: 89, playmaking: 78, defense: 96, rebounding: 76, athleticism: 84 }),
  makePlayer('butler', 'Jimmy Butler', 'Butler', '22', 'MIA', 'Heat', '#B8333D', 'current', 'SF', 89, '2,01m', 'EUA', 'Alma de decisão', { scoring: 86, shooting: 76, playmaking: 83, defense: 90, rebounding: 72, athleticism: 83 }),
  makePlayer('pg13', 'Paul George', 'P. George', '8', 'PHI', 'Sixers', '#4E79A7', 'current', 'SF', 88, '2,03m', 'EUA', 'Fluidez total', { scoring: 87, shooting: 89, playmaking: 79, defense: 87, rebounding: 72, athleticism: 84 }, 'SG'),
  makePlayer('franz', 'Franz Wagner', 'F. Wagner', '22', 'ORL', 'Magic', '#3B82A6', 'current', 'SF', 86, '2,08m', 'Alemanha', 'Corte inteligente', { scoring: 85, shooting: 80, playmaking: 80, defense: 84, rebounding: 72, athleticism: 82 }),

  // PF Current
  makePlayer('giannis', 'Giannis Antetokounmpo', 'Giannis', '34', 'MIL', 'Bucks', '#2E7D5B', 'current', 'PF', 96, '2,11m', 'Grécia', 'Dois passos do meio', { scoring: 96, shooting: 64, playmaking: 87, defense: 95, rebounding: 93, athleticism: 99 }, 'C'),
  makePlayer('ad', 'Anthony Davis', 'A. Davis', '3', 'LAL', 'Lakers', '#D9A441', 'current', 'PF', 93, '2,08m', 'EUA', 'Toco e ponte aérea', { scoring: 90, shooting: 76, playmaking: 74, defense: 96, rebounding: 94, athleticism: 89 }, 'C'),
  makePlayer('banchero', 'Paolo Banchero', 'Banchero', '5', 'ORL', 'Magic', '#3B82A6', 'current', 'PF', 88, '2,08m', 'EUA', 'Criação no tamanho', { scoring: 88, shooting: 80, playmaking: 82, defense: 78, rebounding: 82, athleticism: 86 }),
  makePlayer('siakam', 'Pascal Siakam', 'Siakam', '43', 'IND', 'Pacers', '#D9A441', 'current', 'PF', 87, '2,03m', 'Camarões', 'Giro no garrafão', { scoring: 86, shooting: 79, playmaking: 79, defense: 82, rebounding: 82, athleticism: 87 }),
  makePlayer('mobley', 'Evan Mobley', 'Mobley', '4', 'CLE', 'Cavaliers', '#B8333D', 'current', 'PF', 87, '2,11m', 'EUA', 'Mobilidade defensiva', { scoring: 81, shooting: 73, playmaking: 76, defense: 93, rebounding: 87, athleticism: 88 }, 'C'),
  makePlayer('kat', 'Karl-Anthony Towns', 'Towns', '32', 'NYK', 'Knicks', '#E86A24', 'current', 'PF', 89, '2,13m', 'Rep. Dom.', 'Pivô chutador', { scoring: 89, shooting: 92, playmaking: 75, defense: 76, rebounding: 88, athleticism: 77 }, 'C'),
  makePlayer('zion', 'Zion Williamson', 'Zion', '1', 'NOP', 'Pelicans', '#5B7FA6', 'current', 'PF', 88, '1,98m', 'EUA', 'Trator no aro', { scoring: 92, shooting: 58, playmaking: 80, defense: 75, rebounding: 82, athleticism: 97 }),

  // C Current
  makePlayer('jokic', 'Nikola Jokić', 'Jokić', '15', 'DEN', 'Nuggets', '#D9A441', 'current', 'C', 97, '2,11m', 'Sérvia', 'Gênio do passe', { scoring: 95, shooting: 89, playmaking: 99, defense: 79, rebounding: 96, athleticism: 72 }),
  makePlayer('embiid', 'Joel Embiid', 'Embiid', '21', 'PHI', 'Sixers', '#4E79A7', 'current', 'C', 94, '2,13m', 'Camarões', 'Domínio físico', { scoring: 96, shooting: 83, playmaking: 78, defense: 91, rebounding: 90, athleticism: 82 }),
  makePlayer('wemby', 'Victor Wembanyama', 'Wembanyama', '1', 'SAS', 'Spurs', '#9AA4B2', 'current', 'C', 92, '2,24m', 'França', 'Alienígena dos tocos', { scoring: 88, shooting: 85, playmaking: 80, defense: 98, rebounding: 92, athleticism: 91 }, 'PF'),
  makePlayer('bam', 'Bam Adebayo', 'Bam', '13', 'MIA', 'Heat', '#B8333D', 'current', 'C', 89, '2,06m', 'EUA', 'Versatilidade defensiva', { scoring: 82, shooting: 72, playmaking: 81, defense: 93, rebounding: 88, athleticism: 89 }, 'PF'),
  makePlayer('sabonis', 'Domantas Sabonis', 'Sabonis', '10', 'SAC', 'Kings', '#7B6CA8', 'current', 'C', 89, '2,08m', 'Lituânia', 'Máquina de rebotes', { scoring: 85, shooting: 74, playmaking: 89, defense: 75, rebounding: 96, athleticism: 77 }),
  makePlayer('gobert', 'Rudy Gobert', 'Gobert', '27', 'MIN', 'Timberwolves', '#4E79A7', 'current', 'C', 87, '2,16m', 'França', 'Escudo no aro', { scoring: 74, shooting: 45, playmaking: 58, defense: 97, rebounding: 94, athleticism: 82 }),
  makePlayer('sengun', 'Alperen Şengün', 'Şengün', '28', 'HOU', 'Rockets', '#C44536', 'current', 'C', 87, '2,11m', 'Turquia', 'Criador no poste', { scoring: 85, shooting: 74, playmaking: 87, defense: 76, rebounding: 89, athleticism: 78 }),
];

// Explicit curated rosters for each historical era (≥ 6 players per position in EVERY era!)
const ERA_ROSTER_IDS: Record<
  'era_steph' | 'era_lebron' | 'era_kobe' | 'era_jordan' | 'era_magic_bird',
  string[]
> = {
  era_steph: [
    // PG (7)
    'curry', 'luka', 'sga', 'lillard', 'cp3', 'westbrook', 'morant',
    // SG (7)
    'harden', 'klay', 'kyrie', 'booker', 'edwards', 'mitchell', 'jaylen',
    // SF (7)
    'kd', 'lebron', 'kawhi', 'tatum', 'butler', 'pg13', 'franz',
    // PF (7)
    'giannis', 'ad', 'draymond', 'kat', 'siakam', 'banchero', 'mobley',
    // C (7)
    'jokic', 'embiid', 'wemby', 'bam', 'gobert', 'sabonis', 'marcg',
  ],
  era_lebron: [
    // PG (7)
    'cp3', 'westbrook', 'drose', 'curry', 'rondo', 'parker', 'lillard',
    // SG (7)
    'wade', 'harden', 'kobe', 'kyrie', 'klay', 'rayallen', 'ginobili',
    // SF (7)
    'lebron_prime', 'kd', 'kawhi', 'carmelo', 'pierce', 'butler', 'pg13',
    // PF (7)
    'duncan', 'dirk', 'bosh', 'kg', 'blake', 'klove', 'pau',
    // C (7)
    'dwight', 'ad', 'marcg', 'jokic', 'embiid', 'gobert', 'draymond',
  ],
  era_kobe: [
    // PG (7)
    'nash', 'kidd', 'parker', 'billups', 'arenas', 'cp3', 'rondo',
    // SG (7)
    'kobe', 'iverson', 'wade', 'tmac', 'vince', 'rayallen', 'ginobili',
    // SF (7)
    'lebron_prime', 'carmelo', 'pierce', 'marion', 'peja', 'granthill', 'kd',
    // PF (7)
    'duncan', 'kg', 'dirk', 'pau', 'webber', 'amare', 'bosh',
    // C (7)
    'shaq', 'dwight', 'benwallace', 'yao', 'mourning', 'robinson', 'marcg',
  ],
  era_jordan: [
    // PG (7)
    'stockton', 'isiah', 'payton', 'penny', 'timhardaway', 'kidd', 'magic',
    // SG (7)
    'jordan', 'reggie', 'drexler', 'richmond', 'dumars', 'iverson', 'kobe',
    // SF (7)
    'pippen', 'granthill', 'wilkins', 'mullin', 'bird', 'worthy', 'english',
    // PF (7)
    'malone', 'barkley', 'rodman', 'kemp', 'webber', 'duncan', 'kg',
    // C (7)
    'hakeem', 'shaq', 'robinson', 'ewing', 'mutombo', 'mourning', 'parish',
  ],
  era_magic_bird: [
    // PG (7)
    'magic', 'isiah', 'stockton', 'djohnson', 'fatlever', 'timhardaway', 'payton',
    // SG (7)
    'jordan', 'drexler', 'dumars', 'gervin', 'moncrief', 'reggie', 'richmond',
    // SF (7)
    'bird', 'erving', 'wilkins', 'worthy', 'english', 'mullin', 'pippen',
    // PF (7)
    'mchale', 'barkley', 'malone', 'rodman', 'kemp', 'duncan', 'kg',
    // C (7)
    'kareem', 'moses', 'hakeem', 'parish', 'ewing', 'laimbeer', 'billrussell',
  ],
};

export const ROLE_PLAYER_FALLBACKS: Record<Position, BasketballPlayer> = {
  PG: makePlayer('fa_pg', 'Lucas Silva (Agente Livre)', 'L. Silva', '4', 'FA', 'Livre', '#6C7787', 'current', 'PG', 74, '1,86m', 'Brasil', 'Organizador seguro', { scoring: 72, shooting: 74, playmaking: 78, defense: 72, rebounding: 54, athleticism: 75 }),
  SG: makePlayer('fa_sg', 'Rafael Mendes (Agente Livre)', 'R. Mendes', '8', 'FA', 'Livre', '#6C7787', 'current', 'SG', 74, '1,94m', 'Brasil', 'Chutador de canto', { scoring: 74, shooting: 79, playmaking: 68, defense: 73, rebounding: 58, athleticism: 75 }),
  SF: makePlayer('fa_sf', 'Diego Costa (Agente Livre)', 'D. Costa', '12', 'FA', 'Livre', '#6C7787', 'current', 'SF', 74, '2,01m', 'Brasil', 'Defensor de perímetro', { scoring: 72, shooting: 74, playmaking: 70, defense: 78, rebounding: 70, athleticism: 78 }),
  PF: makePlayer('fa_pf', 'Thiago Rocha (Agente Livre)', 'T. Rocha', '19', 'FA', 'Livre', '#6C7787', 'current', 'PF', 74, '2,06m', 'Brasil', 'Energia no rebote', { scoring: 72, shooting: 66, playmaking: 66, defense: 76, rebounding: 80, athleticism: 76 }),
  C: makePlayer('fa_c', 'Bruno Alves (Agente Livre)', 'B. Alves', '55', 'FA', 'Livre', '#6C7787', 'current', 'C', 74, '2,12m', 'Brasil', 'Presença no garrafão', { scoring: 72, shooting: 52, playmaking: 60, defense: 78, rebounding: 82, athleticism: 72 }),
};

export function getPlayerPool(pool: PlayerPool): BasketballPlayer[] {
  if (pool === 'legends') return ALL_PLAYERS.filter((p) => p.era === 'legend');
  if (pool === 'current') return ALL_PLAYERS.filter((p) => p.era === 'current');
  if (pool === 'mixed') return [...ALL_PLAYERS];
  const ids = new Set(ERA_ROSTER_IDS[pool] ?? []);
  return ALL_PLAYERS.filter((p) => ids.has(p.id));
}

export function buildShuffledDeck(pool: PlayerPool, managerCount: number): BasketballPlayer[] {
  const source = getPlayerPool(pool);
  const byPos: Record<Position, BasketballPlayer[]> = {
    PG: [],
    SG: [],
    SF: [],
    PF: [],
    C: [],
  };

  for (const p of source) {
    byPos[p.position].push(p);
  }

  const shuffle = <T,>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const positions: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];
  for (const pos of positions) {
    byPos[pos] = shuffle(byPos[pos]);
  }

  const targetPerPos = Math.min(7, Math.max(managerCount + 2, 5));
  const selected: Record<Position, BasketballPlayer[]> = {
    PG: byPos.PG.slice(0, targetPerPos),
    SG: byPos.SG.slice(0, targetPerPos),
    SF: byPos.SF.slice(0, targetPerPos),
    PF: byPos.PF.slice(0, targetPerPos),
    C: byPos.C.slice(0, targetPerPos),
  };

  const deck: BasketballPlayer[] = [];
  for (let round = 0; round < targetPerPos; round++) {
    const waveOrder = shuffle(positions);
    for (const pos of waveOrder) {
      const p = selected[pos][round];
      if (p) deck.push(p);
    }
  }

  return deck;
}

export function scaleBaseValue(baseValueOn100: number, roomBudget: number): number {
  const scaled = Math.round((baseValueOn100 / 100) * roomBudget);
  return Math.max(1, scaled);
}

export function getEligibleSlots(player: BasketballPlayer): Position[] {
  return player.secondaryPosition
    ? [player.position, player.secondaryPosition]
    : [player.position];
}
