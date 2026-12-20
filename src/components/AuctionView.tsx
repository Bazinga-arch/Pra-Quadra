import { useEffect, useMemo, useState } from 'react';
import { Clock, Gavel, SkipForward } from 'lucide-react';
import { getEligibleSlots, POOL_MAP, scaleBaseValue } from '../shared/players';
import type { Manager, Position, RoomState } from '../shared/types';
import { POSITION_LABELS, POSITIONS } from '../shared/types';
import { PlayerCard } from './PlayerCard';

interface AuctionViewProps {
  room: RoomState;
  you: Manager;
  clockOffsetMs: number;
  onBid: (amount: number) => void;
  onPass: () => void;
}

function getClientMaxBid(manager: Manager, player: RoomState['auction']['currentPlayer']): number {
  if (!player) return 0;
  const emptyCount = POSITIONS.filter((p) => !manager.roster[p]).length;
  if (emptyCount <= 0) return 0;
  const eligible = getEligibleSlots(player);
  const canFitDirect = eligible.some((p) => !manager.roster[p]);
  const canFitShift =
    !canFitDirect &&
    eligible.some((target) => {
      const occ = manager.roster[target];
      if (!occ) return true;
      return getEligibleSlots(occ.player)
        .filter((p) => p !== target)
        .some((alt) => !manager.roster[alt]);
    });
  if (!canFitDirect && !canFitShift) return 0;
  return Math.max(0, manager.budget - (emptyCount - 1));
}

export function AuctionView({
  room,
  you,
  clockOffsetMs,
  onBid,
  onPass,
}: AuctionViewProps) {
  const { auction } = room;
  const player = auction.currentPlayer;
  const [nowMs, setNowMs] = useState(Date.now() + clockOffsetMs);
  const [customBid, setCustomBid] = useState('');
  const [bidPulse, setBidPulse] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now() + clockOffsetMs);
    }, 100);
    return () => clearInterval(id);
  }, [clockOffsetMs]);

  useEffect(() => {
    if (auction.currentBid > 0) {
      setBidPulse(true);
      const t = setTimeout(() => setBidPulse(false), 240);
      return () => clearTimeout(t);
    }
  }, [auction.currentBid]);

  const remainingMs = Math.max(0, auction.timerEndsAt - nowMs);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const progressPct = Math.min(
    100,
    Math.max(0, (remainingMs / Math.max(1000, auction.timerDuration * 1000)) * 100)
  );
  const isUrgent = remainingSec <= 5 && room.phase === 'auction';

  const maxBid = useMemo(() => getClientMaxBid(you, player), [you, player]);
  const minBid = auction.highestBidderId ? auction.currentBid + 1 : 1;
  const youAreHighest = auction.highestBidderId === you.id;
  const youHaveNoSlot = player ? maxBid === 0 : false;
  const canBid =
    room.phase === 'auction' &&
    Boolean(player) &&
    !youAreHighest &&
    !youHaveNoSlot &&
    maxBid >= minBid;

  const emptySlotsCount = POSITIONS.filter((p) => !you.roster[p]).length;
  const scaledValue = player ? scaleBaseValue(player.baseValue, room.settings.budget) : undefined;
  const rivals = room.managers.filter((m) => m.id !== you.id);

  const handleCustomBid = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.floor(Number(customBid));
    if (val >= minBid && val <= maxBid) {
      onBid(val);
      setCustomBid('');
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Your Starting 5 & Budget */}
        <aside className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-3">
          <div className="rounded-xl border border-white/10 bg-[#151A22] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#E86A24]">Seu quinteto</div>
                <h2 className="truncate text-base font-semibold text-white">
                  {you.teamName}
                </h2>
              </div>
              <div className="text-right">
                <div className="font-mono-num text-2xl font-bold leading-none text-[#D9A441]">
                  ${you.budget}
                </div>
                <div className="mt-0.5 text-[11px] text-[#9AA4B2]">
                  de ${you.startingBudget}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-y border-white/8 py-2 text-xs text-[#9AA4B2]">
              <span>Vagas abertas: {emptySlotsCount}/5</span>
              <span className="font-mono-num text-[#F3F5F8]">
                Máx. lance: ${maxBid}
              </span>
            </div>

            {/* 5 Positions */}
            <div className="mt-3 flex flex-col gap-2">
              {POSITIONS.map((pos: Position) => {
                const entry = you.roster[pos];
                const matchesActive =
                  player &&
                  !entry &&
                  getEligibleSlots(player).includes(pos);
                return (
                  <div
                    key={pos}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors ${
                      entry
                        ? 'border-white/10 bg-[#1B222D]'
                        : matchesActive
                          ? 'border-[#E86A24]/50 bg-[#E86A24]/10'
                          : 'border-dashed border-white/10 bg-[#0E1116]/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-mono-num w-6 text-xs font-bold ${
                          entry ? 'text-[#D9A441]' : matchesActive ? 'text-[#E86A24]' : 'text-[#6C7787]'
                        }`}
                      >
                        {pos}
                      </span>
                      <div className="min-w-0">
                        {entry ? (
                          <>
                            <div className="truncate text-xs font-semibold text-white">
                              {entry.player.shortName}
                            </div>
                            <div className="text-[11px] text-[#9AA4B2]">
                              {entry.player.overall} OVR · {entry.player.teamCode}
                            </div>
                          </>
                        ) : (
                          <div className="text-xs text-[#6C7787]">
                            {POSITION_LABELS[pos].full}
                          </div>
                        )}
                      </div>
                    </div>
                    {entry && (
                      <span className="font-mono-num shrink-0 text-xs font-semibold text-[#D9A441]">
                        ${entry.paidPrice}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Remaining pool counts */}
          <div className="rounded-xl border border-white/8 bg-[#151A22] px-4 py-3">
            <div className="text-xs font-medium text-[#9AA4B2]">
              Ainda disponíveis no baralho
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5 text-center">
              {POSITIONS.map((pos) => (
                <div key={pos} className="rounded-md bg-[#0E1116] py-1.5">
                  <div className="font-mono-num text-[11px] text-[#6C7787]">{pos}</div>
                  <div className="font-mono-num text-sm font-semibold text-white">
                    {auction.remainingCountsByPos[pos] ?? 0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Stage: Player Card + Timer + Bid Controls */}
        <section className="order-1 flex flex-col gap-4 lg:order-2 lg:col-span-6">
          {/* Top Auction Progress Bar */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#151A22] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#9AA4B2]">
              <Gavel className="h-4 w-4 text-[#E86A24]" />
              <span>
                Lote <strong className="font-mono-num text-white">{auction.roundIndex}</strong> de{' '}
                <span className="font-mono-num">{auction.totalLots}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {POOL_MAP[room.settings.pool]?.label ?? 'Misto'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Clock className={`h-4 w-4 ${isUrgent ? 'text-[#EF4444]' : 'text-[#9AA4B2]'}`} />
              <span
                className={`font-mono-num text-lg font-bold leading-none ${
                  isUrgent ? 'text-[#EF4444]' : 'text-white'
                }`}
              >
                {room.phase === 'auction' ? `${remainingSec}s` : '—'}
              </span>
            </div>
          </div>

          {/* Smooth Countdown Track */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full transition-[width] duration-100 ease-linear"
              style={{
                width: room.phase === 'auction' ? `${progressPct}%` : '0%',
                backgroundColor: isUrgent ? '#EF4444' : '#E86A24',
              }}
            />
          </div>

          {/* Active Card or Sold Banner */}
          <div className="relative">
            {player && <PlayerCard player={player} scaledValue={scaledValue} />}

            {room.phase === 'auction_sold' && auction.lastResult && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-[#0E1116]/90 p-6 text-center backdrop-blur-sm">
                <div
                  className={`text-xs font-semibold ${
                    auction.lastResult.sold ? 'text-[#22C55E]' : 'text-[#9AA4B2]'
                  }`}
                >
                  {auction.lastResult.sold ? 'Arrematado' : 'Sem lances'}
                </div>
                <div className="font-display mt-1 text-4xl font-extrabold text-white sm:text-5xl">
                  {auction.lastResult.player.name}
                </div>
                {auction.lastResult.sold ? (
                  <>
                    <div className="mt-3 text-sm text-[#DCE2EA]">
                      Vai para{' '}
                      <strong className="text-white">
                        {auction.lastResult.winnerTeamName}
                      </strong>{' '}
                      ({auction.lastResult.winnerName})
                      {auction.lastResult.slot && (
                        <>
                          {' '}
                          na posição{' '}
                          <strong className="text-[#E86A24]">
                            {auction.lastResult.slot}
                          </strong>
                        </>
                      )}
                    </div>
                    <div className="font-display mt-2 text-5xl font-extrabold text-[#D9A441] tabular-nums">
                      ${auction.lastResult.price}
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-[#9AA4B2]">
                    Ninguém deu lance. Próximo jogador entrando em quadra...
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bidding Console */}
          <div className="rounded-xl border border-white/10 bg-[#151A22] p-5">
            {/* Current High Bid Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
              <div>
                <div className="text-xs text-[#9AA4B2]">
                  {auction.highestBidderId ? 'Maior lance atual' : 'Aguardando primeiro lance'}
                </div>
                <div
                  className={`font-display text-5xl font-extrabold leading-none tabular-nums transition-transform ${
                    bidPulse ? 'animate-bid-pop' : ''
                  } ${youAreHighest ? 'text-[#22C55E]' : 'text-[#D9A441]'}`}
                >
                  ${auction.currentBid}
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-[#9AA4B2]">Liderando o leilão</div>
                <div className="mt-0.5 text-base font-semibold text-white">
                  {auction.highestBidderName
                    ? youAreHighest
                      ? `${auction.highestBidderName} (você)`
                      : auction.highestBidderName
                    : '—'}
                </div>
                {youHaveNoSlot && player && (
                  <div className="mt-0.5 text-xs text-[#E86A24]">
                    Posição já preenchida no seu time
                  </div>
                )}
                {you.passedCurrent && !youHaveNoSlot && !youAreHighest && (
                  <div className="mt-0.5 text-xs text-[#9AA4B2]">
                    Você passou este jogador
                  </div>
                )}
              </div>
            </div>

            {/* Quick Bid Buttons */}
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {[1, 2, 5, 10].map((inc) => {
                const target = auction.highestBidderId ? auction.currentBid + inc : inc;
                const disabled = !canBid || target > maxBid;
                return (
                  <button
                    key={inc}
                    type="button"
                    disabled={disabled}
                    onClick={() => onBid(target)}
                    className="flex flex-col items-center justify-center rounded-lg border border-[#E86A24]/40 bg-[#E86A24]/12 py-2.5 text-white transition-colors hover:bg-[#E86A24]/25 disabled:cursor-not-allowed disabled:border-white/6 disabled:bg-white/4 disabled:text-[#5C6675]"
                  >
                    <span className="font-mono-num text-sm font-bold">
                      {auction.highestBidderId ? `+$${inc}` : `$${inc}`}
                    </span>
                    <span className="font-mono-num text-[11px] opacity-80">
                      ${target}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={!canBid || maxBid < minBid}
                onClick={() => onBid(maxBid)}
                className="col-span-4 flex flex-col items-center justify-center rounded-lg bg-[#E86A24] py-2.5 text-white transition-colors hover:bg-[#F07A36] disabled:cursor-not-allowed disabled:bg-white/8 disabled:text-[#5C6675] sm:col-span-1"
              >
                <span className="text-xs font-bold">Máximo</span>
                <span className="font-mono-num text-[11px] opacity-90">${maxBid}</span>
              </button>
            </div>

            {/* Custom Bid + Pass */}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <form onSubmit={handleCustomBid} className="flex flex-1 gap-2">
                <input
                  type="number"
                  min={minBid}
                  max={maxBid}
                  value={customBid}
                  onChange={(e) => setCustomBid(e.target.value)}
                  disabled={!canBid}
                  placeholder={`Outro valor ($${minBid} – $${maxBid})`}
                  className="font-mono-num min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0E1116] px-3.5 py-2.5 text-sm text-white placeholder-[#5C6675] focus:border-[#E86A24] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!canBid}
                  className="whitespace-nowrap rounded-lg bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/16 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Dar lance
                </button>
              </form>

              <button
                type="button"
                disabled={room.phase !== 'auction' || youAreHighest || you.passedCurrent}
                onClick={onPass}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-transparent px-4 py-2.5 text-xs font-semibold text-[#C3CBD6] transition-colors hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>{you.passedCurrent ? 'Passado' : 'Passar'}</span>
              </button>
            </div>

            {/* Bid History */}
            {auction.bidHistory.length > 0 && (
              <div className="mt-4 flex items-center gap-3 overflow-x-auto border-t border-white/8 pt-3 text-xs">
                <span className="shrink-0 text-[#6C7787]">Lances:</span>
                {auction.bidHistory.slice(0, 6).map((b, i) => (
                  <span
                    key={`${b.managerId}-${b.timestamp}-${i}`}
                    className={`shrink-0 whitespace-nowrap font-mono-num ${
                      i === 0 ? 'font-semibold text-[#D9A441]' : 'text-[#9AA4B2]'
                    }`}
                  >
                    {b.managerName} ${b.amount}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Rivals Live Rosters */}
        <aside className="order-3 flex flex-col gap-3 lg:col-span-3">
          <div className="text-xs font-medium text-[#9AA4B2]">
            Adversários na mesa ({rivals.length})
          </div>
          {rivals.map((rival) => {
            const isLeading = auction.highestBidderId === rival.id;
            const rivalEmpty = POSITIONS.filter((p) => !rival.roster[p]).length;
            const rivalMax = getClientMaxBid(rival, player);

            return (
              <div
                key={rival.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  isLeading
                    ? 'border-[#22C55E]/50 bg-[#17211C]'
                    : 'border-white/10 bg-[#151A22]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-display text-sm font-extrabold text-white"
                      style={{ backgroundColor: rival.color }}
                    >
                      {rival.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">
                        {rival.name}
                      </div>
                      <div className="truncate text-[11px] text-[#9AA4B2]">
                        {isLeading
                          ? 'Maior lance'
                          : rival.passedCurrent
                            ? 'Passou / fora'
                            : rival.isBot
                              ? 'Bot (CPU)'
                              : `${5 - rivalEmpty}/5 montados`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-bold text-[#D9A441]">
                      ${rival.budget}
                    </div>
                    <div className="font-mono-num text-[10px] text-[#6C7787]">
                      máx ${rivalMax}
                    </div>
                  </div>
                </div>

                {/* Compact 5-position strip */}
                <div className="mt-2.5 grid grid-cols-5 gap-1">
                  {POSITIONS.map((pos) => {
                    const entry = rival.roster[pos];
                    return (
                      <div
                        key={pos}
                        title={entry ? `${entry.player.name} ($${entry.paidPrice})` : POSITION_LABELS[pos].full}
                        className={`rounded px-1 py-1 text-center ${
                          entry
                            ? 'bg-white/10 text-white'
                            : 'bg-[#0E1116] text-[#5C6675]'
                        }`}
                      >
                        <div className="font-mono-num text-[10px] font-semibold">
                          {pos}
                        </div>
                        <div className="truncate text-[9px] opacity-80">
                          {entry ? entry.player.overall : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
