import { useState } from 'react';
import { ArrowRight, Shield, Trophy, Users } from 'lucide-react';
import { ALL_PLAYERS, POOL_OPTIONS } from '../shared/players';
import { TACTIC_LIST } from '../shared/tactics';
import type { PlayerPool, RoomSettings } from '../shared/types';

const HERO_ARENA = '/src/assets/images/hero_arena_court_1797715131944.jpg';
const TACTICS_BOARD = '/src/assets/images/tactics_board_wood_1797715131455.jpg';

interface LandingViewProps {
  initialRoomCode?: string;
  onCreateRoom: (name: string, teamName: string, settings: Partial<RoomSettings>) => void;
  onJoinRoom: (code: string, name: string, teamName: string) => void;
  error?: string | null;
  connected: boolean;
}

const BUDGET_PRESETS = [100, 150, 200, 300];

export function LandingView({
  initialRoomCode = '',
  onCreateRoom,
  onJoinRoom,
  error,
  connected,
}: LandingViewProps) {
  const [mode, setMode] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [name, setName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [code, setCode] = useState(initialRoomCode.toUpperCase());
  const [budget, setBudget] = useState(100);
  const [pool, setPool] = useState<PlayerPool>('mixed');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const cleanTeam = teamName.trim() || `${cleanName} Five`;
    if (mode === 'create') {
      onCreateRoom(cleanName, cleanTeam, { budget, pool, maxPlayers: 5, auctionSeconds: 12 });
    } else {
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) return;
      onJoinRoom(cleanCode, cleanName, cleanTeam);
    }
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#F3F5F8]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0E1116]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#inicio"
            className="font-display whitespace-nowrap shrink-0 text-2xl font-extrabold tracking-tight text-white"
          >
            Pra Quadra
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#9AA4B2] md:flex">
            <button
              type="button"
              onClick={() => scrollTo('como-funciona')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              Como funciona
            </button>
            <button
              type="button"
              onClick={() => scrollTo('taticas')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              Táticas
            </button>
            <button
              type="button"
              onClick={() => scrollTo('formato')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              Torneio
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                scrollTo('inicio');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              Entrar na sala
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              setMode('create');
              scrollTo('inicio');
            }}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#E86A24] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
          >
            Criar sala
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <section id="inicio" className="relative overflow-hidden border-b border-white/8">
        {!heroImgFailed && (
          <img
            src={HERO_ARENA}
            alt="Quadra de basquete iluminada"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(14,17,22,0.96) 0%, rgba(14,17,22,0.82) 55%, rgba(14,17,22,0.92) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-[1200px] items-stretch gap-12 px-6 py-14 lg:grid-cols-12 lg:py-20">
          {/* Left Hero Copy */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <div className="text-sm font-medium text-[#E86A24]">
              Leilão de Basquete · Até 5 amigos por sala
            </div>
            <h1
              className="font-display mt-3 max-w-2xl font-extrabold leading-[0.94] tracking-tight text-white"
              style={{ fontSize: 'clamp(2.8rem, 5.2vw, 4.75rem)', textWrap: 'balance' }}
            >
              Monte o seu cinco. Vença no leilão e na tática.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#B6BFC9]">
              Defina o orçamento da mesa, dispute lances em tempo real com seus amigos por
              lendas e craques atuais, escolha o plano de jogo de cada partida e encare a
              Grande Final.
            </p>

            {/* Unboxed Key Facts Strip */}
            <div className="mt-10 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6">
              <div>
                <div className="font-display text-3xl font-bold text-white tabular-nums">
                  Até 5
                </div>
                <div className="mt-0.5 text-xs text-[#9AA4B2]">técnicos por sala</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-white tabular-nums">
                  {ALL_PLAYERS.length}
                </div>
                <div className="mt-0.5 text-xs text-[#9AA4B2]">lendas e craques</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-white tabular-nums">
                  {TACTIC_LIST.length}
                </div>
                <div className="mt-0.5 text-xs text-[#9AA4B2]">táticas de quadra</div>
              </div>
            </div>
          </div>

          {/* Right Action Panel */}
          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-xl border border-white/10 bg-[#151A22]/95 p-6 shadow-2xl backdrop-blur-sm sm:p-7">
              <div>
                {/* Segmented Mode Control */}
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0E1116] p-1">
                  <button
                    type="button"
                    onClick={() => setMode('create')}
                    className={`whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
                      mode === 'create'
                        ? 'bg-[#1F2733] text-white'
                        : 'text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    Criar sala
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('join')}
                    className={`whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
                      mode === 'join'
                        ? 'bg-[#1F2733] text-white'
                        : 'text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    Entrar com código
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#9AA4B2]">
                      Seu nome
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Enrico"
                      maxLength={22}
                      required
                      className="w-full rounded-lg border border-white/10 bg-[#0E1116] px-3.5 py-2.5 text-sm text-white placeholder-[#5C6675] focus:border-[#E86A24] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#9AA4B2]">
                      Nome do seu time (opcional)
                    </label>
                    <input
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Ex: Reis do Garrafão"
                      maxLength={26}
                      className="w-full rounded-lg border border-white/10 bg-[#0E1116] px-3.5 py-2.5 text-sm text-white placeholder-[#5C6675] focus:border-[#E86A24] focus:outline-none"
                    />
                  </div>

                  {mode === 'join' ? (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA4B2]">
                        Código da sala
                      </label>
                      <input
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        placeholder="Ex: BKT429"
                        maxLength={6}
                        required
                        className="font-mono-num w-full rounded-lg border border-white/10 bg-[#0E1116] px-3.5 py-2.5 text-base font-semibold uppercase tracking-widest text-white placeholder-[#5C6675] focus:border-[#E86A24] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label className="text-xs font-medium text-[#9AA4B2]">
                            Orçamento por técnico
                          </label>
                          <span className="font-mono-num text-sm font-semibold text-[#D9A441]">
                            ${budget}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {BUDGET_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setBudget(preset)}
                              className={`font-mono-num rounded-md border py-2 text-xs font-semibold transition-colors ${
                                budget === preset
                                  ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                                  : 'border-white/8 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                              }`}
                            >
                              ${preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#9AA4B2]">
                          Elenco / Era do leilão
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                          {POOL_OPTIONS.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setPool(item.id)}
                              className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                                pool === item.id
                                  ? 'border-[#E86A24] bg-[#E86A24]/15 text-white'
                                  : 'border-white/8 bg-[#0E1116] text-[#9AA4B2] hover:text-white'
                              }`}
                            >
                              <div className="truncate text-xs font-semibold leading-tight">
                                {item.shortLabel}
                              </div>
                              <div className="mt-0.5 truncate text-[10px] opacity-70">
                                {item.years}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {error && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!connected}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#E86A24] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>
                      {mode === 'create' ? 'Criar sala agora' : 'Entrar na sala'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {!connected && (
                <p className="mt-4 text-center text-xs text-[#9AA4B2]">
                  Conectando ao servidor da sala...
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section id="como-funciona" className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Do leilão à taça em três etapas
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9AA4B2]">
            Inspirado na dinâmica rápida de gerenciamento de verba, adaptado para o quinteto
            titular do basquete.
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          <div className="border-t border-white/12 pt-5">
            <Users className="h-5 w-5 text-[#E86A24]" />
            <h3 className="mt-3 text-lg font-semibold text-white">
              1. Sala fechada e verba igual
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9AA4B2]">
              Reúna até 5 amigos com um código único (ou complete com técnicos bots). O
              anfitrião define o orçamento de todos antes de começar.
            </p>
          </div>
          <div className="border-t border-white/12 pt-5">
            <Shield className="h-5 w-5 text-[#D9A441]" />
            <h3 className="mt-3 text-lg font-semibold text-white">
              2. Leilão das 5 posições
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9AA4B2]">
              Um jogador surge por vez com cronômetro ao vivo. Dê lances para fechar PG, SG,
              SF, PF e C — sempre reservando ao menos $1 para cada vaga vazia.
            </p>
          </div>
          <div className="border-t border-white/12 pt-5">
            <Trophy className="h-5 w-5 text-[#22C55E]" />
            <h3 className="mt-3 text-lg font-semibold text-white">
              3. Pontos corridos e Final
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9AA4B2]">
              Todos se enfrentam em partidas simuladas posse a posse com tabela de
              classificação. Os dois melhores decidem o título na Grande Final.
            </p>
          </div>
        </div>
      </section>

      {/* Tactics Preview */}
      <section id="taticas" className="border-y border-white/8 bg-[#12161D]">
        <div className="mx-auto grid max-w-[1200px] items-stretch gap-10 px-6 py-16 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Escolha a tática que encaixa no seu elenco
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9AA4B2]">
              Antes de cada duelo — e no intervalo de todas as partidas — você pode mudar o
              estilo ofensivo, o esquema defensivo, o ritmo e o seu cestinha principal.
            </p>
            <div className="relative mt-6 overflow-hidden rounded-xl border border-white/10">
              <img
                src={TACTICS_BOARD}
                alt="Prancheta tática de basquete"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
            {TACTIC_LIST.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#171D27] p-4"
              >
                <div>
                  <h3 className="font-display text-xl font-bold leading-tight text-white">
                    {t.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA4B2]">
                    {t.summary}
                  </p>
                </div>
                <div className="mt-3 border-t border-white/8 pt-2.5 text-[11px] text-[#C3CBD6]">
                  {t.strengths.split('·')[0].trim()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tournament Format */}
      <section id="formato" className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="flex flex-col justify-between gap-6 border-t border-white/10 pt-8 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Pronto para entrar em quadra?
            </h2>
            <p className="mt-2 text-sm text-[#9AA4B2]">
              Com 2 participantes o duelo tem ida, volta e Grande Final. Com 3 a 5
              participantes, todos jogam contra todos na fase de classificação e os 2
              primeiros decidem o troféu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              scrollTo('inicio');
            }}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#E86A24] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#F07A36]"
          >
            Criar minha sala
          </button>
        </div>
      </section>

      <footer className="border-t border-white/8 py-6">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 text-xs text-[#6C7787]">
          <span>Pra Quadra · Leilão de Basquete</span>
          <span>Salas de 2 a 5 participantes</span>
        </div>
      </footer>
    </div>
  );
}
