import { useState } from 'react';
import { Bot, Check, Copy, Play, Trash2, Users } from 'lucide-react';
import { getPlayerPool, POOL_OPTIONS } from '../shared/players';
import type { Manager, RoomSettings, RoomState } from '../shared/types';

interface LobbyViewProps {
  room: RoomState;
  you: Manager;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onUpdateProfile: (teamName: string) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartAuction: () => void;
}

const BUDGET_PRESETS = [100, 150, 200, 300, 500];

export function LobbyView({
  room,
  you,
  onUpdateSettings,
  onUpdateProfile,
  onAddBot,
  onRemoveBot,
  onStartAuction,
}: LobbyViewProps) {
  const [copied, setCopied] = useState(false);
  const [customBudget, setCustomBudget] = useState(String(room.settings.budget));
  const [editingTeam, setEditingTeam] = useState(you.teamName);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?sala=${room.code}`
      : `?sala=${room.code}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const applyCustomBudget = () => {
    const val = Math.max(50, Math.min(1000, Math.round(Number(customBudget) || 100)));
    setCustomBudget(String(val));
    onUpdateSettings({ budget: val });
  };

  const emptySpots = Math.max(0, room.settings.maxPlayers - room.managers.length);
  const canStart = you.isHost && room.managers.length >= 2;

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-8">
      {/* Room Code Banner */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div>
          <div className="text-xs font-medium text-[#E86A24]">
            Sala de espera · {room.managers.length} de {room.settings.maxPlayers} ocupadas
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Chame seus amigos para a mesa
          </h1>
          <p className="mt-1.5 text-sm text-[#9AA4B2]">
            Compartilhe o código ou o link direto. Quando todos estiverem prontos, o
            anfitrião abre o leilão.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-[#151A22] px-5 py-3.5">
          <div>
            <div className="text-[11px] text-[#9AA4B2]">Código da sala</div>
            <div className="font-mono-num text-2xl font-bold tracking-[0.18em] text-[#D9A441]">
              {room.code}
            </div>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className="ml-2 flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/14"
          >
            {copied ? <Check className="h-4 w-4 text-[#22C55E]" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copiado' : 'Copiar link'}</span>
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Managers List */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Users className="h-4 w-4 text-[#E86A24]" />
              <span>Técnicos na sala</span>
            </h2>
            {you.isHost && emptySpots > 0 && (
              <button
                type="button"
                onClick={onAddBot}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#151A22] px-3 py-1.5 text-xs font-semibold text-[#DCE2EA] transition-colors hover:bg-[#1E2631]"
              >
                <Bot className="h-3.5 w-3.5 text-[#D9A441]" />
                <span>Adicionar bot</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {room.managers.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#151A22] px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-lg font-extrabold text-white"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-white">
                        {m.name}
                      </span>
                      <span className="text-xs text-[#9AA4B2]">
                        {m.id === you.id
                          ? 'Você'
                          : m.isHost
                            ? 'Anfitrião'
                            : m.isBot
                              ? 'Bot (CPU)'
                              : m.connected
                                ? 'Conectado'
                                : 'Reconectando'}
                      </span>
                    </div>
                    <div className="truncate text-xs text-[#9AA4B2]">{m.teamName}</div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-semibold text-[#D9A441]">
                      ${room.settings.budget}
                    </div>
                    <div className="text-[11px] text-[#6C7787]">verba inicial</div>
                  </div>
                  {you.isHost && m.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(m.id)}
                      aria-label={`Remover ${m.name}`}
                      className="rounded-lg p-2 text-[#9AA4B2] transition-colors hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Empty slots */}
            {Array.from({ length: emptySpots }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="flex items-center justify-between rounded-xl border border-dashed border-white/10 px-4 py-3.5 text-xs text-[#6C7787]"
              >
                <span>Vaga livre #{room.managers.length + i + 1}</span>
                <span>Aguardando amigo entrar com o código {room.code}</span>
              </div>
            ))}
          </div>

          {/* Your team name editor */}
          <div className="mt-6 rounded-xl border border-white/10 bg-[#151A22] p-4">
            <label className="block text-xs font-medium text-[#9AA4B2]">
              Nome do seu time no torneio
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={editingTeam}
                onChange={(e) => setEditingTeam(e.target.value)}
                maxLength={26}
                className="flex-1 rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-sm text-white focus:border-[#E86A24] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onUpdateProfile(editingTeam)}
                className="whitespace-nowrap rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/16"
              >
                Salvar nome
              </button>
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-white/10 bg-[#151A22] p-6">
            <h2 className="text-base font-semibold text-white">Regras da sala</h2>
            <p className="mt-1 text-xs text-[#9AA4B2]">
              {you.isHost
                ? 'Você é o anfitrião e pode personalizar orçamento, elenco e relógio.'
                : 'Apenas o anfitrião pode alterar as regras antes do leilão.'}
            </p>

            {/* Budget */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#C3CBD6]">Orçamento de cada jogador</span>
                <span className="font-mono-num text-base font-bold text-[#D9A441]">
                  ${room.settings.budget}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!you.isHost}
                    onClick={() => {
                      setCustomBudget(String(preset));
                      onUpdateSettings({ budget: preset });
                    }}
                    className={`font-mono-num rounded-md border py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      room.settings.budget === preset
                        ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                        : 'border-white/8 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    ${preset}
                  </button>
                ))}
              </div>

              {you.isHost && (
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="number"
                    min={50}
                    max={1000}
                    value={customBudget}
                    onChange={(e) => setCustomBudget(e.target.value)}
                    placeholder="Valor (50–1000)"
                    className="font-mono-num flex-1 rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-[#E86A24] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={applyCustomBudget}
                    className="whitespace-nowrap rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/16"
                  >
                    Definir valor
                  </button>
                </div>
              )}
            </div>

            {/* Player Pool / Eras */}
            <div className="mt-6">
              <div className="text-xs font-medium text-[#C3CBD6]">Pool / Era dos jogadores</div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {POOL_OPTIONS.map((item) => {
                  const count = getPlayerPool(item.id).length;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!you.isHost}
                      onClick={() => onUpdateSettings({ pool: item.id })}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        room.settings.pool === item.id
                          ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                          : 'border-white/8 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold">{item.label}</span>
                        <span className="font-mono-num shrink-0 text-[10px] opacity-70">
                          {count}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] opacity-75">
                        {item.years}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auction Timer */}
            <div className="mt-6">
              <div className="text-xs font-medium text-[#C3CBD6]">Tempo por jogador no leilão</div>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {[10, 12, 15].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={!you.isHost}
                    onClick={() => onUpdateSettings({ auctionSeconds: sec })}
                    className={`font-mono-num rounded-md border py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      room.settings.auctionSeconds === sec
                        ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                        : 'border-white/8 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Start Button */}
            <div className="mt-8 border-t border-white/10 pt-5">
              {you.isHost ? (
                <>
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartAuction}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E86A24] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Iniciar leilão</span>
                  </button>
                  {room.managers.length < 2 && (
                    <p className="mt-2 text-center text-xs text-[#9AA4B2]">
                      Adicione pelo menos mais 1 amigo ou um bot para começar.
                    </p>
                  )}
                </>
              ) : (
                <div className="rounded-lg border border-white/8 bg-[#0E1116] px-4 py-3 text-center text-xs text-[#9AA4B2]">
                  Aguardando o anfitrião iniciar o leilão...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
