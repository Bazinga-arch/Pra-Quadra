import { useState } from 'react';
import type { BasketballPlayer } from '../shared/types';
import { POSITION_LABELS } from '../shared/types';

interface PlayerCardProps {
  player: BasketballPlayer;
  scaledValue?: number;
  compact?: boolean;
}

const CARD_BG_LEGEND = '/src/assets/images/card_bg_legend_1797715131600.jpg';
const CARD_BG_CURRENT = '/src/assets/images/card_bg_current_1797715134529.jpg';

const ATTR_ROWS: { key: keyof BasketballPlayer['attrs']; label: string }[] = [
  { key: 'scoring', label: 'Pontuação' },
  { key: 'shooting', label: '3 Pontos' },
  { key: 'playmaking', label: 'Passe' },
  { key: 'defense', label: 'Defesa' },
  { key: 'rebounding', label: 'Rebote' },
  { key: 'athleticism', label: 'Físico' },
];

export function PlayerCard({ player, scaledValue, compact = false }: PlayerCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isLegend = player.era === 'legend';
  const accentColor = isLegend ? '#D9A441' : '#E86A24';
  const posText = player.secondaryPosition
    ? `${player.position} / ${player.secondaryPosition}`
    : player.position;

  return (
    <div
      key={player.id}
      className="animate-card-enter relative w-full overflow-hidden rounded-xl border border-white/12 bg-[#141922] shadow-2xl"
    >
      {/* Textured trading card backdrop */}
      {!imgFailed && (
        <img
          src={isLegend ? CARD_BG_LEGEND : CARD_BG_CURRENT}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLegend
            ? 'linear-gradient(180deg, rgba(14,17,22,0.52) 0%, rgba(14,17,22,0.82) 55%, rgba(14,17,22,0.96) 100%)'
            : 'linear-gradient(180deg, rgba(14,17,22,0.48) 0%, rgba(14,17,22,0.8) 55%, rgba(14,17,22,0.96) 100%)',
        }}
      />

      <div className={`relative z-10 flex flex-col ${compact ? 'p-4 gap-3' : 'p-6 gap-5'}`}>
        {/* Top metadata row (unboxed, clean separators) */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[#C3CBD6]">
              <span style={{ color: accentColor }}>
                {isLegend ? 'Lenda' : 'Atual'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{posText}</span>
              <span aria-hidden="true">·</span>
              <span>{POSITION_LABELS[player.position].full}</span>
              <span aria-hidden="true">·</span>
              <span>{player.height}</span>
            </div>

            <h2
              className={`font-display mt-1 font-extrabold leading-[0.95] tracking-tight text-white ${
                compact ? 'text-3xl' : 'text-4xl sm:text-5xl'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {player.name}
            </h2>

            <div className="mt-1.5 flex items-center gap-2 text-xs text-[#9AA4B2]">
              <span className="font-medium text-[#DCE2EA]">{player.teamName}</span>
              <span aria-hidden="true">·</span>
              <span>{player.signature}</span>
              <span aria-hidden="true">·</span>
              <span>{player.country}</span>
            </div>
          </div>

          {/* Overall + jersey visual block */}
          <div className="flex shrink-0 flex-col items-end">
            <div
              className="font-display font-extrabold leading-none tabular-nums"
              style={{
                fontSize: compact ? '2.5rem' : '3.5rem',
                color: accentColor,
              }}
            >
              {player.overall}
            </div>
            <div className="font-mono-num mt-0.5 text-xs text-[#9AA4B2]">
              OVR · #{player.number}
            </div>
          </div>
        </div>

        {/* Jersey graphic strip */}
        {!compact && (
          <div className="flex items-center justify-between border-y border-white/10 py-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/15 font-display text-2xl font-extrabold text-white"
                style={{
                  background: `linear-gradient(135deg, ${player.teamColor}44, ${player.teamColor}18)`,
                }}
              >
                {player.number}
              </div>
              <div className="text-xs leading-relaxed text-[#9AA4B2]">
                <div className="font-semibold text-[#F3F5F8]">
                  {player.tier === 'ouro'
                    ? 'Superestrela Histórica'
                    : player.tier === 'elite'
                      ? 'Nível All-NBA'
                      : player.tier === 'craque'
                        ? 'Titular de Elite'
                        : 'Reforço de Rotação'}
                </div>
                <div>
                  {player.secondaryPosition
                    ? `Versátil: encaixa em ${POSITION_LABELS[player.position].full} ou ${POSITION_LABELS[player.secondaryPosition].full}`
                    : `Especialista em ${POSITION_LABELS[player.position].full}`}
                </div>
              </div>
            </div>

            {scaledValue !== undefined && (
              <div className="text-right">
                <div className="text-[11px] text-[#9AA4B2]">Referência</div>
                <div className="font-mono-num text-lg font-semibold text-white">
                  ${scaledValue}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Attributes Grid */}
        <div className={`grid gap-x-6 gap-y-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
          {ATTR_ROWS.map(({ key, label }) => {
            const val = player.attrs[key];
            const barColor =
              val >= 94 ? '#D9A441' : val >= 86 ? '#E86A24' : val >= 76 ? '#6E85A3' : '#556070';
            return (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9AA4B2]">{label}</span>
                  <span className="font-mono-num font-semibold text-[#F3F5F8]">{val}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(10, Math.min(100, val))}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
