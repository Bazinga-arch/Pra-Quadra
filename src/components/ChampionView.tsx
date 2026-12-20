import { RotateCcw, Trophy } from 'lucide-react';
import { TACTICS } from '../shared/tactics';
import type { Manager, RoomState } from '../shared/types';
import { POSITIONS } from '../shared/types';

const TROPHY_IMG = '/src/assets/images/trophy_championship_1797715131234.jpg';

interface ChampionViewProps {
  room: RoomState;
  you: Manager;
  onRestart: () => void;
}

export function ChampionView({ room, you, onRestart }: ChampionViewProps) {
  const champion = room.managers.find((m) => m.id === room.championId);
  const finalMatch = room.schedule.find((m) => m.isFinal);

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-10">
      {/* Champion Hero */}
      <div className="grid items-center gap-8 rounded-2xl border border-[#D9A441]/30 bg-[#14171D] p-7 sm:p-10 lg:grid-cols-12">
        <div className="flex flex-col lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D9A441]">
            <Trophy className="h-4 w-4" />
            <span>Campeão da temporada · Sala {room.code}</span>
          </div>
          <h1
            className="font-display mt-2 font-extrabold leading-[0.95] text-white"
            style={{ fontSize: 'clamp(2.8rem, 5vw, 4.5rem)', textWrap: 'balance' }}
          >
            {champion?.teamName ?? 'Grande Campeão'}
          </h1>
          <p className="mt-2 text-base text-[#C3CBD6]">
            Comandado por <strong className="text-white">{champion?.name}</strong> na
            tática <strong className="text-[#E86A24]">{champion ? TACTICS[champion.tactics.tactic].name : ''}</strong>
            {finalMatch && finalMatch.homeScore !== undefined && finalMatch.awayScore !== undefined && (
              <>
                {' '}
                · Placar da Final: {Math.max(finalMatch.homeScore, finalMatch.awayScore)} a{' '}
                {Math.min(finalMatch.homeScore, finalMatch.awayScore)}
              </>
            )}
          </p>

          {room.finalsMvp && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="text-xs text-[#9AA4B2]">MVP da Grande Final</div>
              <div className="font-display mt-0.5 text-3xl font-bold text-[#D9A441]">
                {room.finalsMvp.playerName}
              </div>
              <div className="font-mono-num mt-0.5 text-xs text-[#C3CBD6]">
                {room.finalsMvp.line}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {you.isHost ? (
              <button
                type="button"
                onClick={onRestart}
                className="flex items-center gap-2 rounded-lg bg-[#E86A24] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Novo leilão na mesma sala</span>
              </button>
            ) : (
              <div className="rounded-lg border border-white/10 bg-[#0E1116] px-4 py-2.5 text-xs text-[#9AA4B2]">
                Aguardando o anfitrião iniciar um novo leilão...
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[#D9A441]/25 bg-[#0E1116]">
            <img
              src={TROPHY_IMG}
              alt="Troféu de campeão de basquete"
              referrerPolicy="no-referrer"
              className="aspect-square w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Champion Starting 5 */}
      {champion && (
        <div className="mt-8">
          <h2 className="text-base font-semibold text-white">
            Quinteto campeão — {champion.teamName}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {POSITIONS.map((pos) => {
              const entry = champion.roster[pos];
              return (
                <div
                  key={pos}
                  className="rounded-xl border border-[#D9A441]/25 bg-[#151A22] p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-bold text-[#D9A441]">{pos}</span>
                    <span className="font-mono-num text-[#C3CBD6]">
                      {entry?.player.overall} OVR
                    </span>
                  </div>
                  <div className="font-display mt-2 text-2xl font-bold text-white">
                    {entry?.player.shortName}
                  </div>
                  <div className="mt-0.5 text-xs text-[#9AA4B2]">
                    {entry?.player.teamName} · ${entry?.paidPrice ?? 0}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Final Standings & Results */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#151A22] p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-white">
            Classificação da fase inicial
          </h3>
          <table className="mt-3 w-full text-left font-mono-num text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-[#6C7787]">
                <th className="py-2 font-medium">#</th>
                <th className="py-2 font-sans font-medium">Time</th>
                <th className="py-2 text-right font-medium">V</th>
                <th className="py-2 text-right font-medium">D</th>
                <th className="py-2 text-right font-medium">Saldo</th>
                <th className="py-2 text-right font-medium">Pts</th>
              </tr>
            </thead>
            <tbody>
              {room.standings.map((row, idx) => (
                <tr key={row.managerId} className="border-b border-white/6 text-[#DCE2EA]">
                  <td className={`py-2.5 font-bold ${idx < 2 ? 'text-[#D9A441]' : 'text-[#6C7787]'}`}>
                    {idx + 1}
                  </td>
                  <td className="py-2.5 font-sans font-medium text-white">
                    {row.teamName}
                  </td>
                  <td className="py-2.5 text-right">{row.wins}</td>
                  <td className="py-2.5 text-right">{row.losses}</td>
                  <td className="py-2.5 text-right">
                    {row.diff > 0 ? `+${row.diff}` : row.diff}
                  </td>
                  <td className="py-2.5 text-right font-bold text-white">
                    {row.tablePoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151A22] p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-white">Resultados do torneio</h3>
          <div className="mt-3 flex flex-col gap-2">
            {room.schedule.map((m) => (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-xs ${
                  m.isFinal ? 'border border-[#D9A441]/30 bg-[#1B1A16]' : 'bg-[#0E1116]'
                }`}
              >
                <span className={m.isFinal ? 'font-semibold text-[#D9A441]' : 'text-[#6C7787]'}>
                  {m.roundLabel}
                </span>
                <span className="font-mono-num text-white">
                  {m.homeName} <strong>{m.homeScore}</strong> – <strong>{m.awayScore}</strong>{' '}
                  {m.awayName}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
