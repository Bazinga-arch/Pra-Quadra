import {
  DEFENSE_SCHEME_LIST,
  getMatchupAdvantage,
  getRosterSynergyScore,
  TACTIC_LIST,
  TACTICS,
} from '../shared/tactics';
import type { Manager, ManagerTactics, Position } from '../shared/types';
import { POSITION_LABELS, POSITIONS } from '../shared/types';

interface TacticsEditorProps {
  manager: Manager;
  opponent?: Manager;
  onChange: (partial: Partial<ManagerTactics>) => void;
  compact?: boolean;
}

export function TacticsEditor({
  manager,
  opponent,
  onChange,
  compact = false,
}: TacticsEditorProps) {
  const currentTactic = TACTICS[manager.tactics.tactic];
  const matchup = opponent
    ? getMatchupAdvantage(manager.tactics.tactic, opponent.tactics.tactic)
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Matchup feedback banner when facing a specific opponent */}
      {opponent && matchup && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
            matchup === 'vantagem'
              ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#C8F5D8]'
              : matchup === 'desvantagem'
                ? 'border-[#EF4444]/35 bg-[#EF4444]/10 text-[#FFD0D0]'
                : 'border-white/10 bg-[#151A22] text-[#C3CBD6]'
          }`}
        >
          <span>
            <strong className="font-semibold">
              {matchup === 'vantagem'
                ? 'Vantagem tática'
                : matchup === 'desvantagem'
                  ? 'Alerta tático'
                  : 'Confronto equilibrado'}
            </strong>{' '}
            — {currentTactic.name} contra {TACTICS[opponent.tactics.tactic].name} ({opponent.teamName})
          </span>
        </div>
      )}

      {/* Offensive Tactic Grid */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Tática ofensiva ({TACTIC_LIST.length} sistemas)
          </h3>
          <span className="text-xs text-[#9AA4B2]">
            Encaixe considera os atributos do seu cinco
          </span>
        </div>

        <div
          className={`grid gap-2.5 ${
            compact
              ? 'max-h-[280px] grid-cols-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4'
              : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {TACTIC_LIST.map((t) => {
            const active = manager.tactics.tactic === t.id;
            const synergy = getRosterSynergyScore(manager, t.id);
            const vsOpp = opponent ? getMatchupAdvantage(t.id, opponent.tactics.tactic) : null;

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ tactic: t.id })}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#E86A24] bg-[#E86A24]/14'
                    : 'border-white/8 bg-[#12161E] hover:border-white/18 hover:bg-[#171D27]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-xl font-bold leading-tight text-white">
                      {t.name}
                    </span>
                    <span
                      className={`font-mono-num shrink-0 text-xs font-semibold ${
                        synergy >= 90 ? 'text-[#D9A441]' : 'text-[#9AA4B2]'
                      }`}
                    >
                      {synergy}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA4B2]">{t.summary}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/8 pt-2 text-[11px]">
                  <span className="truncate text-[#C3CBD6]">{t.strengths.split('·')[0].trim()}</span>
                  {vsOpp && vsOpp !== 'neutro' && (
                    <span
                      className={`shrink-0 font-semibold ${
                        vsOpp === 'vantagem' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                      }`}
                    >
                      {vsOpp === 'vantagem' ? 'Vantagem' : 'Risco'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Defense Scheme + Pace + Go-To Scorer */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Defense */}
        <div className="rounded-xl border border-white/8 bg-[#12161E] p-4">
          <div className="text-xs font-semibold text-white">Esquema defensivo</div>
          <div className="mt-2.5 flex flex-col gap-1.5">
            {DEFENSE_SCHEME_LIST.map((def) => {
              const active = manager.tactics.defense === def.id;
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onChange({ defense: def.id })}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#E86A24] bg-[#E86A24]/14 text-white'
                      : 'border-white/6 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  <div className="text-xs font-semibold">{def.name}</div>
                  <div className="text-[11px] opacity-80">{def.summary}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pace */}
        <div className="rounded-xl border border-white/8 bg-[#12161E] p-4">
          <div className="text-xs font-semibold text-white">Ritmo de jogo</div>
          <div className="mt-2.5 flex flex-col gap-1.5">
            {(
              [
                { id: 'lento', label: 'Controlado', sub: 'Trabalha o relógio e valoriza a posse' },
                { id: 'equilibrado', label: 'Equilibrado', sub: 'Adapta conforme a leitura de quadra' },
                { id: 'rapido', label: 'Acelerado', sub: 'Mais posses e transição o tempo todo' },
              ] as const
            ).map((p) => {
              const active = manager.tactics.pace === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ pace: p.id })}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#E86A24] bg-[#E86A24]/14 text-white'
                      : 'border-white/6 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  <div className="text-xs font-semibold">{p.label}</div>
                  <div className="text-[11px] opacity-80">{p.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Go-To Scorer */}
        <div className="rounded-xl border border-white/8 bg-[#12161E] p-4">
          <div className="text-xs font-semibold text-white">Cestinha principal</div>
          <div className="mt-2.5 flex flex-col gap-1.5">
            {POSITIONS.map((pos: Position) => {
              const entry = manager.roster[pos];
              const active = manager.tactics.goToSlot === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onChange({ goToSlot: pos })}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-left transition-colors ${
                    active
                      ? 'border-[#D9A441] bg-[#D9A441]/14 text-white'
                      : 'border-white/6 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  <span className="truncate text-xs">
                    <strong className="font-mono-num mr-1.5 text-[11px] opacity-80">
                      {pos}
                    </strong>
                    {entry ? entry.player.shortName : POSITION_LABELS[pos].full}
                  </span>
                  {entry && (
                    <span className="font-mono-num shrink-0 text-[11px] font-semibold text-[#D9A441]">
                      {entry.player.attrs.scoring}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
