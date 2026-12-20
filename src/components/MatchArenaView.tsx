import { useEffect, useState } from 'react';
import { ArrowRight, FastForward, Play, Trophy } from 'lucide-react';
import { formatClock } from '../shared/simulator';
import { DEFENSE_SCHEMES, TACTICS } from '../shared/tactics';
import type { Manager, ManagerTactics, RoomState } from '../shared/types';
import { TacticsEditor } from './TacticsEditor';

interface MatchArenaViewProps {
  room: RoomState;
  you: Manager;
  clockOffsetMs: number;
  onUpdateTactics: (tactics: Partial<ManagerTactics>) => void;
  onStartMatch: () => void;
  onSetSpeed: (speed: 1 | 2 | 4) => void;
  onSkip: () => void;
  onHalftimeReady: () => void;
  onNextMatch: () => void;
}

export function MatchArenaView({
  room,
  you,
  clockOffsetMs,
  onUpdateTactics,
  onStartMatch,
  onSetSpeed,
  onSkip,
  onHalftimeReady,
  onNextMatch,
}: MatchArenaViewProps) {
  const match = room.activeMatch;
  const [activeTab, setActiveTab] = useState<'feed' | 'box' | 'standings'>('feed');
  const [nowMs, setNowMs] = useState(Date.now() + clockOffsetMs);

  useEffect(() => {
    if (room.phase !== 'match_halftime') return;
    const id = setInterval(() => setNowMs(Date.now() + clockOffsetMs), 250);
    return () => clearInterval(id);
  }, [room.phase, clockOffsetMs]);

  if (!match) return null;

  const homeManager = room.managers.find((m) => m.id === match.homeId);
  const awayManager = room.managers.find((m) => m.id === match.awayId);
  const isHome = you.id === match.homeId;
  const isAway = you.id === match.awayId;
  const isParticipant = isHome || isAway;
  const opponent = isHome ? awayManager : isAway ? homeManager : undefined;

  const quarterLabel =
    match.quarter >= 5 ? `OT${match.quarter - 4}` : `${match.quarter}ºQ`;
  const lastEvent = match.lastEvent;
  const reversedEvents = [...match.events].reverse();

  const halftimeLeftSec = Math.max(
    0,
    Math.ceil((match.halftimeEndsAt - nowMs) / 1000)
  );

  const hasRemainingMatches =
    room.schedule.some((m) => !m.completed) ||
    !room.schedule.some((m) => m.isFinal);

  const winnerManager = match.winnerId
    ? room.managers.find((m) => m.id === match.winnerId)
    : undefined;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
      {/* Final Banner Kicker */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {match.isFinal && <Trophy className="h-4 w-4 text-[#D9A441]" />}
          <span
            className={`font-semibold ${
              match.isFinal ? 'text-[#D9A441]' : 'text-[#E86A24]'
            }`}
          >
            {match.roundLabel}
          </span>
          {match.tacticalNote && (
            <>
              <span className="text-[#6C7787]" aria-hidden="true">·</span>
              <span className="text-[#9AA4B2]">{match.tacticalNote}</span>
            </>
          )}
        </div>

        {(room.phase === 'match_live' || room.phase === 'match_halftime') && (
          <div className="flex items-center gap-1.5">
            {([1, 2, 4] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSetSpeed(spd)}
                className={`font-mono-num rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  match.speed === spd
                    ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                    : 'border-white/10 bg-[#151A22] text-[#9AA4B2] hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
            <button
              type="button"
              onClick={onSkip}
              className="ml-1 flex items-center gap-1 rounded-md border border-white/10 bg-[#151A22] px-2.5 py-1 text-xs font-semibold text-[#C3CBD6] transition-colors hover:bg-white/10"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>Simular fim</span>
            </button>
          </div>
        )}
      </div>

      {/* Broadcast Scoreboard */}
      <div
        className={`rounded-xl border p-5 sm:p-6 ${
          match.isFinal
            ? 'border-[#D9A441]/35 bg-[#17181E]'
            : 'border-white/10 bg-[#151A22]'
        }`}
      >
        <div className="grid items-center gap-4 md:grid-cols-12">
          {/* Home Team */}
          <div className="flex items-center gap-3.5 md:col-span-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-xl font-extrabold text-white"
              style={{ backgroundColor: match.homeColor }}
            >
              {homeManager?.initials ?? 'HM'}
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-2xl font-bold leading-tight text-white">
                {match.homeName}
              </div>
              <div className="truncate text-xs text-[#9AA4B2]">
                {TACTICS[match.homeTactics.tactic].shortName} ·{' '}
                {DEFENSE_SCHEMES[match.homeTactics.defense].name}
              </div>
            </div>
          </div>

          {/* Score + Clock Center */}
          <div className="flex items-center justify-center gap-5 md:col-span-4">
            <span className="font-display text-5xl font-extrabold tabular-nums text-white sm:text-6xl">
              {match.homeScore}
            </span>
            <div className="flex flex-col items-center">
              <span className="font-mono-num text-xs font-semibold text-[#E86A24]">
                {room.phase === 'pre_match'
                  ? 'Pré-jogo'
                  : room.phase === 'match_halftime'
                    ? 'Intervalo'
                    : room.phase === 'match_end'
                      ? 'Final'
                      : quarterLabel}
              </span>
              <span className="font-mono-num mt-0.5 text-lg font-bold text-[#DCE2EA]">
                {room.phase === 'match_end' ? '00:00' : formatClock(match.clockSec)}
              </span>
            </div>
            <span className="font-display text-5xl font-extrabold tabular-nums text-white sm:text-6xl">
              {match.awayScore}
            </span>
          </div>

          {/* Away Team */}
          <div className="flex items-center justify-end gap-3.5 text-right md:col-span-4">
            <div className="min-w-0">
              <div className="truncate font-display text-2xl font-bold leading-tight text-white">
                {match.awayName}
              </div>
              <div className="truncate text-xs text-[#9AA4B2]">
                {TACTICS[match.awayTactics.tactic].shortName} ·{' '}
                {DEFENSE_SCHEMES[match.awayTactics.defense].name}
              </div>
            </div>
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-xl font-extrabold text-white"
              style={{ backgroundColor: match.awayColor }}
            >
              {awayManager?.initials ?? 'AW'}
            </div>
          </div>
        </div>

        {/* Quarter-by-quarter breakdown */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-6 border-t border-white/8 pt-3 font-mono-num text-xs text-[#9AA4B2]">
          {match.quarterScores.home.map((hs, idx) => {
            const as = match.quarterScores.away[idx] ?? 0;
            const qName = idx >= 4 ? `OT${idx - 3}` : `Q${idx + 1}`;
            return (
              <div key={qName} className="flex items-center gap-1.5">
                <span className="text-[#6C7787]">{qName}:</span>
                <span className="text-white">{hs}</span>
                <span>–</span>
                <span className="text-white">{as}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* PRE-MATCH TACTICS BRIEFING */}
      {room.phase === 'pre_match' && (
        <div className="mt-6 rounded-xl border border-white/10 bg-[#151A22] p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-white/8 pb-4 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold text-white">
                {match.isFinal ? 'Ajuste final antes da decisão' : 'Plano de jogo antes da partida'}
              </h2>
              <p className="mt-1 text-xs text-[#9AA4B2]">
                {isParticipant
                  ? `Escolha sua tática ofensiva, defesa e cestinha contra ${opponent?.teamName ?? 'o rival'}.`
                  : 'Você não joga esta rodada, mas pode ajustar sua tática enquanto assiste.'}
              </p>
            </div>

            <button
              type="button"
              onClick={onStartMatch}
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E86A24] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{match.isFinal ? 'Começar a Grande Final' : 'Iniciar partida'}</span>
            </button>
          </div>

          <div className="mt-5">
            <TacticsEditor
              manager={you}
              opponent={opponent}
              onChange={onUpdateTactics}
              compact
            />
          </div>
        </div>
      )}

      {/* HALFTIME TACTICAL TIMEOUT */}
      {room.phase === 'match_halftime' && (
        <div className="mt-6 rounded-xl border border-[#D9A441]/40 bg-[#171A21] p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-white/8 pb-4 md:flex-row md:items-center">
            <div>
              <div className="font-mono-num text-xs font-semibold text-[#D9A441]">
                Intervalo · Tempo técnico ({halftimeLeftSec}s)
              </div>
              <h2 className="font-display mt-0.5 text-3xl font-bold text-white">
                Mude a tática para o 2º tempo
              </h2>
            </div>
            <button
              type="button"
              onClick={onHalftimeReady}
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E86A24] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Retomar jogo</span>
            </button>
          </div>
          <div className="mt-4">
            <TacticsEditor
              manager={you}
              opponent={opponent}
              onChange={onUpdateTactics}
              compact
            />
          </div>
        </div>
      )}

      {/* POST-MATCH SUMMARY */}
      {room.phase === 'match_end' && (
        <div className="mt-6 flex flex-col justify-between gap-5 rounded-xl border border-[#22C55E]/35 bg-[#141D18] p-6 md:flex-row md:items-center">
          <div>
            <div className="text-xs font-semibold text-[#22C55E]">Partida encerrada</div>
            <h2 className="font-display mt-1 text-3xl font-bold text-white">
              Vitória de {winnerManager?.teamName ?? ''}
            </h2>
            {match.mvp && (
              <div className="mt-1 text-sm text-[#C3CBD6]">
                Destaque da partida: <strong className="text-[#D9A441]">{match.mvp.playerName}</strong>{' '}
                ({match.mvp.line})
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onNextMatch}
            className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E86A24] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
          >
            <span>
              {hasRemainingMatches && !room.schedule.some((m) => !m.completed)
                ? 'Ir para a Grande Final'
                : 'Próxima partida'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* LIVE COURT + FEED / BOX SCORE / STANDINGS */}
      {room.phase !== 'pre_match' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Interactive SVG Hardwood Court */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#1B1714] p-4">
              <svg
                viewBox="0 0 100 50"
                className="aspect-[2/1] w-full rounded-lg border border-white/15 bg-[#2A2018]"
                role="img"
                aria-label="Quadra de basquete com localização da última jogada"
              >
                {/* Hardwood subtle alternating stripes */}
                <defs>
                  <pattern
                    id="hardwood"
                    width="4"
                    height="50"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="4" height="50" fill="#2A2018" />
                    <rect width="2" height="50" fill="#2E241B" />
                  </pattern>
                </defs>
                <rect x="0" y="0" width="100" height="50" fill="url(#hardwood)" />

                {/* Left & Right Paint */}
                <rect x="0" y="17" width="19" height="16" fill={match.awayColor} fillOpacity="0.32" stroke="#E7DCC9" strokeOpacity="0.6" strokeWidth="0.4" />
                <rect x="81" y="17" width="19" height="16" fill={match.homeColor} fillOpacity="0.32" stroke="#E7DCC9" strokeOpacity="0.6" strokeWidth="0.4" />

                {/* Center line & circle */}
                <line x1="50" y1="0" x2="50" y2="50" stroke="#E7DCC9" strokeOpacity="0.65" strokeWidth="0.4" />
                <circle cx="50" cy="25" r="6" fill="none" stroke="#E7DCC9" strokeOpacity="0.65" strokeWidth="0.4" />
                <circle cx="50" cy="25" r="2.2" fill="#E86A24" fillOpacity="0.45" />

                {/* 3-point arcs */}
                <path d="M 0 5 L 14 5 A 21 21 0 0 1 14 45 L 0 45" fill="none" stroke="#E7DCC9" strokeOpacity="0.6" strokeWidth="0.4" />
                <path d="M 100 5 L 86 5 A 21 21 0 0 0 86 45 L 100 45" fill="none" stroke="#E7DCC9" strokeOpacity="0.6" strokeWidth="0.4" />

                {/* Free throw circles */}
                <circle cx="19" cy="25" r="6" fill="none" stroke="#E7DCC9" strokeOpacity="0.5" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
                <circle cx="81" cy="25" r="6" fill="none" stroke="#E7DCC9" strokeOpacity="0.5" strokeWidth="0.35" strokeDasharray="1.5 1.5" />

                {/* Hoops */}
                <circle cx="5.2" cy="25" r="1.2" fill="none" stroke="#E86A24" strokeWidth="0.5" />
                <circle cx="94.8" cy="25" r="1.2" fill="none" stroke="#E86A24" strokeWidth="0.5" />

                {/* Recent shot markers (last 6 events) */}
                {match.events.slice(-6).map((ev, idx, arr) => {
                  if (ev.type === 'quarter_start' || ev.type === 'timeout' || ev.type === 'final_buzzer') return null;
                  const isLatest = idx === arr.length - 1;
                  const markerColor =
                    ev.type === 'made_3'
                      ? '#D9A441'
                      : ev.type === 'made_2' || ev.type === 'dunk' || ev.type === 'free_throw'
                        ? '#22C55E'
                        : ev.type === 'block' || ev.type === 'steal'
                          ? '#3B82A6'
                          : '#EF4444';
                  return (
                    <g key={ev.id} opacity={isLatest ? 1 : 0.3}>
                      {isLatest && (ev.type === 'made_2' || ev.type === 'made_3' || ev.type === 'dunk') && (
                        <line
                          x1={ev.courtX}
                          y1={ev.courtY}
                          x2={ev.teamSide === 'home' ? 94.8 : 5.2}
                          y2={25}
                          stroke={markerColor}
                          strokeWidth="0.45"
                          strokeDasharray="1.2 1"
                        />
                      )}
                      <circle
                        cx={ev.courtX}
                        cy={ev.courtY}
                        r={isLatest ? 2.4 : 1.2}
                        fill={markerColor}
                        stroke="#0E1116"
                        strokeWidth="0.4"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Latest Play Caption */}
              {lastEvent && (
                <div className="mt-3 flex items-start justify-between gap-4 border-t border-white/10 pt-3">
                  <div>
                    <div className="font-mono-num text-[11px] text-[#E86A24]">
                      {lastEvent.quarter >= 5 ? `OT${lastEvent.quarter - 4}` : `${lastEvent.quarter}ºQ`} · {lastEvent.clockLabel}
                      {lastEvent.teamName && ` · ${lastEvent.teamName}`}
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-white">
                      {lastEvent.description}
                    </p>
                  </div>
                  {lastEvent.pointsScored > 0 && (
                    <span className="font-display shrink-0 text-2xl font-extrabold text-[#D9A441]">
                      +{lastEvent.pointsScored}
                    </span>
                  )}
                </div>
              )}

              {/* Momentum bar */}
              <div className="mt-3 flex items-center gap-3 text-[11px] text-[#9AA4B2]">
                <span className="truncate">{match.homeName}</span>
                <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/40"
                  />
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(50, Math.abs(match.homeMomentum) / 2)}%`,
                      marginLeft:
                        match.homeMomentum >= 0
                          ? `${50 - Math.min(50, match.homeMomentum / 2)}%`
                          : '50%',
                      backgroundColor:
                        match.homeMomentum >= 0 ? match.homeColor : match.awayColor,
                    }}
                  />
                </div>
                <span className="truncate text-right">{match.awayName}</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Tabbed Feed / Box Score / Standings */}
          <div className="flex flex-col rounded-xl border border-white/10 bg-[#151A22] lg:col-span-5">
            <div className="flex border-b border-white/10 p-1.5">
              {(
                [
                  { id: 'feed', label: 'Narração' },
                  { id: 'box', label: 'Estatísticas' },
                  { id: 'standings', label: 'Classificação' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#222A36] text-white'
                      : 'text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="max-h-[420px] flex-1 overflow-y-auto p-4">
              {activeTab === 'feed' && (
                <div className="flex flex-col gap-2.5">
                  {reversedEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`border-b border-white/6 pb-2.5 text-xs ${
                        ev.highlight ? 'text-white' : 'text-[#B6BFC9]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono-num text-[11px] text-[#6C7787]">
                        <span>
                          {ev.quarter >= 5 ? `OT${ev.quarter - 4}` : `${ev.quarter}ºQ`} {ev.clockLabel}
                          {ev.teamName ? ` · ${ev.teamName}` : ''}
                        </span>
                        <span className="text-[#9AA4B2]">
                          {ev.homeScore}–{ev.awayScore}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed">{ev.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'box' && (
                <div className="flex flex-col gap-5">
                  {[
                    { title: match.homeName, box: match.homeBox },
                    { title: match.awayName, box: match.awayBox },
                  ].map((side) => (
                    <div key={side.title}>
                      <div className="mb-2 text-xs font-semibold text-white">
                        {side.title}
                      </div>
                      <table className="w-full text-left font-mono-num text-[11px]">
                        <thead>
                          <tr className="border-b border-white/10 text-[#6C7787]">
                            <th className="py-1 font-medium">Atleta</th>
                            <th className="py-1 text-right font-medium">PTS</th>
                            <th className="py-1 text-right font-medium">REB</th>
                            <th className="py-1 text-right font-medium">AST</th>
                            <th className="py-1 text-right font-medium">ROB</th>
                            <th className="py-1 text-right font-medium">TOC</th>
                            <th className="py-1 text-right font-medium">3PT</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.values(side.box).map((row) => (
                            <tr key={row.playerId} className="border-b border-white/5 text-[#DCE2EA]">
                              <td className="py-1.5 font-sans">
                                <span className="mr-1.5 font-mono-num text-[10px] text-[#6C7787]">
                                  {row.position}
                                </span>
                                {row.shortName}
                              </td>
                              <td className="py-1.5 text-right font-semibold text-white">
                                {row.pts}
                              </td>
                              <td className="py-1.5 text-right">{row.reb}</td>
                              <td className="py-1.5 text-right">{row.ast}</td>
                              <td className="py-1.5 text-right text-[#9AA4B2]">{row.stl}</td>
                              <td className="py-1.5 text-right text-[#9AA4B2]">{row.blk}</td>
                              <td className="py-1.5 text-right text-[#9AA4B2]">
                                {row.tpm}/{row.tpa}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'standings' && (
                <table className="w-full text-left font-mono-num text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] text-[#6C7787]">
                      <th className="py-1.5 font-medium">#</th>
                      <th className="py-1.5 font-sans font-medium">Time</th>
                      <th className="py-1.5 text-right font-medium">V</th>
                      <th className="py-1.5 text-right font-medium">D</th>
                      <th className="py-1.5 text-right font-medium">Saldo</th>
                      <th className="py-1.5 text-right font-medium">Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {room.standings.map((row, idx) => (
                      <tr key={row.managerId} className="border-b border-white/6 text-[#DCE2EA]">
                        <td className={`py-2 font-bold ${idx < 2 ? 'text-[#D9A441]' : 'text-[#6C7787]'}`}>
                          {idx + 1}
                        </td>
                        <td className="py-2 font-sans font-medium text-white">
                          {row.teamName}
                        </td>
                        <td className="py-2 text-right">{row.wins}</td>
                        <td className="py-2 text-right">{row.losses}</td>
                        <td className="py-2 text-right">
                          {row.diff > 0 ? `+${row.diff}` : row.diff}
                        </td>
                        <td className="py-2 text-right font-bold text-white">
                          {row.tablePoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
