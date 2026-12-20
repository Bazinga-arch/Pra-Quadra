import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Volume2, VolumeX } from 'lucide-react';
import { AuctionView } from './components/AuctionView';
import { ChampionView } from './components/ChampionView';
import { LandingView } from './components/LandingView';
import { LobbyView } from './components/LobbyView';
import { MatchArenaView } from './components/MatchArenaView';
import { RosterReviewView } from './components/RosterReviewView';
import { isMuted, playCue, setMuted } from './lib/audio';
import type {
  ClientMessage,
  ManagerTactics,
  Position,
  RoomSettings,
  RoomState,
  ServerMessage,
} from './shared/types';

const STORAGE_KEY_SESSION = 'pra_quadra_session_v1';

interface SavedSession {
  code: string;
  name: string;
  teamName: string;
  sessionToken: string;
}

function loadSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

function saveSession(session: SavedSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(STORAGE_KEY_SESSION);
    } else {
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

function getQueryRoomCode(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('sala') || '').trim().toUpperCase().slice(0, 6);
}

export default function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pendingProfileRef = useRef<{ name: string; teamName: string } | null>(null);

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [youId, setYouId] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'warn' } | null>(null);
  const [muted, setMutedState] = useState(isMuted());
  const [initialCode] = useState(() => getQueryRoomCode());

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const sendMessage = useCallback((msg: ClientMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      const saved = loadSession();
      const queryCode = getQueryRoomCode();
      // Auto-rejoin saved room if matching URL or no URL override
      if (saved && (!queryCode || queryCode === saved.code)) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: saved.code,
            name: saved.name,
            teamName: saved.teamName,
            sessionToken: saved.sessionToken,
          } satisfies ClientMessage)
        );
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerMessage;
      } catch {
        return;
      }

      if (msg.type === 'room:state') {
        setRoom(msg.state);
        setYouId(msg.youId);
        setClockOffsetMs(msg.state.serverNow - Date.now());
        setError(null);

        if (msg.sessionToken) {
          const me = msg.state.managers.find((m) => m.id === msg.youId);
          saveSession({
            code: msg.state.code,
            name: me?.name || pendingProfileRef.current?.name || 'Técnico',
            teamName: me?.teamName || pendingProfileRef.current?.teamName || 'Meu Time',
            sessionToken: msg.sessionToken,
          });
          // Sync URL query param quietly for easy sharing
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('sala', msg.state.code);
            window.history.replaceState({}, '', url.toString());
          } catch {
            // ignore
          }
        }
      } else if (msg.type === 'room:error') {
        setError(msg.message);
        showToast(msg.message, 'warn');
        // Clear dead session if room vanished
        if (msg.message.includes('não encontrada')) {
          saveSession(null);
        }
      } else if (msg.type === 'room:toast') {
        showToast(msg.message, msg.tone ?? 'info');
      } else if (msg.type === 'sound:cue') {
        playCue(msg.cue);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };

    ws.onerror = () => {
      // handled in onclose
    };
  }, [showToast]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  const handleCreateRoom = (name: string, teamName: string, settings: Partial<RoomSettings>) => {
    pendingProfileRef.current = { name, teamName };
    setError(null);
    sendMessage({ type: 'room:create', name, teamName, settings });
  };

  const handleJoinRoom = (code: string, name: string, teamName: string) => {
    pendingProfileRef.current = { name, teamName };
    setError(null);
    const saved = loadSession();
    sendMessage({
      type: 'room:join',
      code,
      name,
      teamName,
      sessionToken: saved && saved.code === code ? saved.sessionToken : undefined,
    });
  };

  const handleLeaveRoom = () => {
    sendMessage({ type: 'room:leave' });
    saveSession(null);
    setRoom(null);
    setYouId(null);
    setError(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('sala');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const you = room && youId ? room.managers.find((m) => m.id === youId) ?? null : null;

  // Landing screen when not in a room
  if (!room || !you) {
    return (
      <LandingView
        initialRoomCode={initialCode}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        error={error}
        connected={connected}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#F3F5F8]">
      {/* Compact Room Header */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0E1116]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <span className="font-display whitespace-nowrap shrink-0 text-2xl font-extrabold tracking-tight text-white">
              Pra Quadra
            </span>
            <span className="hidden text-xs text-[#9AA4B2] sm:inline">
              Sala <strong className="font-mono-num text-[#D9A441]">{room.code}</strong>
              {' · '}
              Orçamento <span className="font-mono-num text-white">${room.settings.budget}</span>
              {' · '}
              {room.managers.length}/{room.settings.maxPlayers} técnicos
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
              className="flex items-center justify-center rounded-lg border border-white/10 bg-[#151A22] p-2 text-[#C3CBD6] transition-colors hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#151A22] px-3 py-2 text-xs font-semibold text-[#C3CBD6] transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Active Phase */}
      <main>
        {room.phase === 'lobby' && (
          <LobbyView
            room={room}
            you={you}
            onUpdateSettings={(settings) => sendMessage({ type: 'room:update_settings', settings })}
            onUpdateProfile={(teamName) => sendMessage({ type: 'room:update_profile', teamName })}
            onAddBot={() => sendMessage({ type: 'room:add_bot' })}
            onRemoveBot={(botId) => sendMessage({ type: 'room:remove_bot', botId })}
            onStartAuction={() => sendMessage({ type: 'auction:start' })}
          />
        )}

        {(room.phase === 'auction' || room.phase === 'auction_sold') && (
          <AuctionView
            room={room}
            you={you}
            clockOffsetMs={clockOffsetMs}
            onBid={(amount) => sendMessage({ type: 'auction:bid', amount })}
            onPass={() => sendMessage({ type: 'auction:pass' })}
          />
        )}

        {room.phase === 'roster_review' && (
          <RosterReviewView
            room={room}
            you={you}
            onSwapSlots={(slotA: Position, slotB: Position) =>
              sendMessage({ type: 'roster:swap', slotA, slotB })
            }
            onUpdateTactics={(tactics: Partial<ManagerTactics>) =>
              sendMessage({ type: 'tactics:update', tactics })
            }
            onReady={() => sendMessage({ type: 'roster:ready' })}
          />
        )}

        {(room.phase === 'pre_match' ||
          room.phase === 'match_live' ||
          room.phase === 'match_halftime' ||
          room.phase === 'match_end') && (
          <MatchArenaView
            room={room}
            you={you}
            clockOffsetMs={clockOffsetMs}
            onUpdateTactics={(tactics) => sendMessage({ type: 'tactics:update', tactics })}
            onStartMatch={() => sendMessage({ type: 'match:start_now' })}
            onSetSpeed={(speed) => sendMessage({ type: 'match:set_speed', speed })}
            onSkip={() => sendMessage({ type: 'match:skip' })}
            onHalftimeReady={() => sendMessage({ type: 'match:halftime_ready' })}
            onNextMatch={() => sendMessage({ type: 'match:next' })}
          />
        )}

        {room.phase === 'champion' && (
          <ChampionView
            room={room}
            you={you}
            onRestart={() => sendMessage({ type: 'room:restart' })}
          />
        )}
      </main>

      {/* Non-intrusive toast */}
      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 max-w-sm rounded-lg border px-4 py-2.5 text-xs font-medium shadow-2xl ${
            toast.tone === 'success'
              ? 'border-[#22C55E]/40 bg-[#14201A] text-[#C8F5D8]'
              : toast.tone === 'warn'
                ? 'border-[#EF4444]/40 bg-[#231516] text-[#FFD0D0]'
                : 'border-white/15 bg-[#19202B] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
