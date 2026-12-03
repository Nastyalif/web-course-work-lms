import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiClient, restoreSession, setAccessToken, unwrapResponse } from '../../api/client';
import type { components } from '../../api/schema';

type UserPublic = components['schemas']['UserPublic'];

interface AuthContextValue {
  user: UserPublic | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function init(): Promise<void> {
      const restored = await restoreSession();
      if (restored) {
        const me = await apiClient.GET('/auth/me', {});
        if (isMounted && me.data) {
          setUser(me.data);
        }
      }
      if (isMounted) {
        setIsLoading(false);
      }
    }

    void init();

    return () => {
      isMounted = false;
    };
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const result = unwrapResponse(
      await apiClient.POST('/auth/login', { body: { email, password } }),
    );
    setAccessToken(result.accessToken);
    setUser(result.user);
  }

  async function register(email: string, password: string, fullName: string): Promise<void> {
    const result = unwrapResponse(
      await apiClient.POST('/auth/register', { body: { email, password, fullName } }),
    );
    setAccessToken(result.accessToken);
    setUser(result.user);
  }

  async function logout(): Promise<void> {
    await apiClient.POST('/auth/logout', {});
    setAccessToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth має використовуватися всередині AuthProvider.');
  }
  return context;
}
