import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Play } from 'lucide-react';
import { getEligibleSlots } from '../shared/players';
import { TACTICS } from '../shared/tactics';
import type { Manager, ManagerTactics, Position, RoomState } from '../shared/types';
import { POSITION_LABELS, POSITIONS } from '../shared/types';
import { TacticsEditor } from './TacticsEditor';

interface RosterReviewViewProps {
  room: RoomState;
  you: Manager;
  onSwapSlots: (slotA: Position, slotB: Position) => void;
  onUpdateTactics: (tactics: Partial<ManagerTactics>) => void;
  onReady: () => void;
}

export function RosterReviewView({
  room,
  you,
  onSwapSlots,
  onUpdateTactics,
  onReady,
}: RosterReviewViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<Position | null>(null);

  const avgOvr = Math.round(
    POSITIONS.reduce((sum, pos) => sum + (you.roster[pos]?.player.overall ?? 74), 0) / 5
  );

  const handleSlotClick = (slot: Position) => {
    if (!selectedSlot) {
      setSelectedSlot(slot);
      return;
    }
    if (selectedSlot === slot) {
      setSelectedSlot(null);
      return;
    }
    const a = you.roster[selectedSlot];
    const b = you.roster[slot];
    if (
      a &&
      b &&
      getEligibleSlots(a.player).includes(slot) &&
      getEligibleSlots(b.player).includes(selectedSlot)
    ) {
      onSwapSlots(selectedSlot, slot);
    }
    setSelectedSlot(null);
  };

  const nextOppMatch = room.schedule.find(
    (m) => !m.completed && (m.homeId === you.id || m.awayId === you.id)
  );
  const nextOpp = nextOppMatch
    ? room.managers.find(
        (m) => m.id === (nextOppMatch.homeId === you.id ? nextOppMatch.awayId : nextOppMatch.homeId)
      )
    : undefined;

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <div className="text-xs font-medium text-[#D9A441]">
            Leilão concluído · Média geral {avgOvr} OVR
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold text-white sm:text-5xl">
            Ajuste o seu cinco e a sua tática
          </h1>
          <p className="mt-1.5 text-sm text-[#9AA4B2]">
            Você pode trocar atletas versáteis de posição e definir como o seu time vai
            jogar no torneio.
          </p>
        </div>

        <button
          type="button"
          onClick={onReady}
          className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E86A24] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
        >
          {you.readyForNext ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
          <span>
            {you.isHost ? 'Iniciar partidas' : you.readyForNext ? 'Pronto' : 'Confirmar elenco'}
          </span>
        </button>
      </div>

      {/* Your Starting 5 Cards */}
      <div className="mt-7">
        <div className="mb-3 flex items-center justify-between text-xs text-[#9AA4B2]">
          <span className="font-semibold text-white">Seu quinteto titular</span>
          {selectedSlot ? (
            <span className="flex items-center gap-1 text-[#E86A24]">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Clique em outra posição compatível para trocar com {selectedSlot}
            </span>
          ) : (
            <span>Clique em um atleta versátil para trocar posição</span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {POSITIONS.map((pos) => {
            const entry = you.roster[pos];
            const isSelected = selectedSlot === pos;
            const isGoTo = you.tactics.goToSlot === pos;
            return (
              <button
                key={pos}
                type="button"
                onClick={() => handleSlotClick(pos)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#E86A24] bg-[#E86A24]/15'
                    : 'border-white/10 bg-[#151A22] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-bold text-[#E86A24]">
                    {pos} · {POSITION_LABELS[pos].full}
                  </span>
                  {entry && (
                    <span className="font-mono-num text-sm font-bold text-white">
                      {entry.player.overall}
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <div className="font-display text-2xl font-bold leading-tight text-white">
                    {entry ? entry.player.shortName : '—'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#9AA4B2]">
                    {entry?.player.teamName}
                    {entry?.player.secondaryPosition && ` · ${entry.player.position}/${entry.player.secondaryPosition}`}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2 text-[11px] text-[#9AA4B2]">
                  <span className="font-mono-num">
                    {entry?.paidPrice ? `Pago $${entry.paidPrice}` : 'Agente livre'}
                  </span>
                  {isGoTo && (
                    <span className="font-semibold text-[#D9A441]">Cestinha</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactics Editor */}
      <div className="mt-8 rounded-xl border border-white/10 bg-[#151A22] p-6">
        <TacticsEditor
          manager={you}
          opponent={nextOpp}
          onChange={onUpdateTactics}
        />
      </div>

      {/* Schedule + Rivals summary */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#151A22] p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-white">Tabela de jogos</h3>
          <p className="mt-0.5 text-xs text-[#9AA4B2]">
            Os 2 melhores da fase classificatória avançam para a Grande Final.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {room.schedule.map((match) => (
              <div
                key={match.id}
                className="flex items-center justify-between rounded-lg bg-[#0E1116] px-3.5 py-2.5 text-xs"
              >
                <span className="text-[#6C7787]">{match.roundLabel}</span>
                <span className="font-semibold text-white">
                  {match.homeName}{' '}
                  <span className="mx-1 font-normal text-[#6C7787]">vs</span>{' '}
                  {match.awayName}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151A22] p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-white">Resumo dos times</h3>
          <div className="mt-4 flex flex-col gap-2.5">
            {room.managers.map((m) => {
              const ovr = Math.round(
                POSITIONS.reduce((s, p) => s + (m.roster[p]?.player.overall ?? 74), 0) / 5
              );
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg bg-[#0E1116] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded font-display text-xs font-bold text-white"
                      style={{ backgroundColor: m.color }}
                    >
                      {m.initials}
                    </span>
                    <div>
                      <div className="font-semibold text-white">{m.teamName}</div>
                      <div className="text-[11px] text-[#9AA4B2]">
                        {m.name} · {TACTICS[m.tactics.tactic].name}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-bold text-[#D9A441]">{ovr} OVR</div>
                    <div className="text-[11px] text-[#6C7787]">
                      {m.readyForNext ? 'Pronto' : 'Ajustando'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
