'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ActorContext, HealthResponse } from '@fincore/contracts';
import {
  ApiClientError,
  clearSession,
  getHealth,
  loadSession,
  saveSession,
  type StoredSession,
} from '@/lib/api-client';
import { DEMO_ACTORS, buildMockToken } from '@/components/LoginCard';
import LoginCard from '@/components/LoginCard';
import { AppShell } from '@/components/AppShell';

interface BackofficeSessionValue {
  token: string;
  actor: ActorContext;
  health: HealthResponse | null;
  refreshHealth: () => Promise<void>;
  logout: () => void;
}

const BackofficeSessionContext = createContext<BackofficeSessionValue | null>(null);

export function useBackofficeSession(): BackofficeSessionValue {
  const value = useContext(BackofficeSessionContext);
  if (!value) {
    throw new Error('useBackofficeSession must be used inside BackofficeSessionProvider');
  }
  return value;
}

export function parseMockActor(token: string): ActorContext | null {
  const parts = token.split('|');
  if (parts.length !== 4) return null;
  const [userId, officeIdsRaw, rolesRaw, statusRaw] = parts as [string, string, string, string];
  if (!userId || !officeIdsRaw || !rolesRaw) return null;
  if (statusRaw !== 'ACTIVE' && statusRaw !== 'DISABLED') return null;
  return {
    userId,
    oidcSubject: `mock:${userId}`,
    status: statusRaw,
    officeIds: officeIdsRaw.split(',').filter(Boolean),
    roles: rolesRaw.split(',').filter(Boolean),
    correlationId: 'web-ui',
  };
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiClientError) {
    return `${err.code} (${err.statusCode})${err.correlationId ? ` · corr ${err.correlationId}` : ''}: ${err.message}`;
  }
  if (err instanceof Error) return err.message;
  return 'Terjadi kesalahan tidak dikenal.';
}

export function BackofficeSessionProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [token, setToken] = useState('');
  const [session, setSession] = useState<StoredSession | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    const stored = loadSession();
    if (stored) {
      setToken(stored.token);
      setSession(stored);
    } else {
      const demo = DEMO_ACTORS[0];
      if (demo) {
        setToken(buildMockToken(demo));
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !session) return;
    let cancelled = false;
    getHealth(session.token)
      .then((resp) => {
        if (!cancelled) setHealth(resp);
      })
      .catch(() => {
        if (!cancelled) setHealth(null);
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, session]);

  const handleLogin = useCallback(async (rawToken: string) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const parsed = parseMockActor(rawToken);
      if (!parsed) {
        setLoginError('Token mock tidak valid. Format: userId|officeId|roles|status');
        return;
      }
      const resp = await getHealth(rawToken);
      const nextSession: StoredSession = { token: rawToken, actor: parsed };
      saveSession(nextSession);
      setHealth(resp);
      setSession(nextSession);
    } catch (err) {
      setLoginError(errorMessage(err));
    } finally {
      setLoginLoading(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setSession(null);
    setHealth(null);
  }, []);

  const refreshHealth = useCallback(async () => {
    if (!session) return;
    try {
      setHealth(await getHealth(session.token));
    } catch {
      setHealth(null);
    }
  }, [session]);

  const value = useMemo<BackofficeSessionValue | null>(() => {
    if (!session) return null;
    return {
      token: session.token,
      actor: session.actor,
      health,
      refreshHealth,
      logout: handleLogout,
    };
  }, [session, health, refreshHealth, handleLogout]);

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-sm text-slate-500">Memuat sesi…</p>
      </main>
    );
  }

  if (!value) {
    return (
      <LoginCard
        token={token}
        onTokenChange={setToken}
        onLogin={handleLogin}
        error={loginError}
        loading={loginLoading}
      />
    );
  }

  return (
    <BackofficeSessionContext.Provider value={value}>
      <AppShell actor={value.actor} health={value.health} onLogout={value.logout}>
        {children}
      </AppShell>
    </BackofficeSessionContext.Provider>
  );
}
