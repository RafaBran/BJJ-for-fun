import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, clearToken, getToken, setToken } from '../api/client';
import type { Me } from '../api/tipos';

type AuthValue = {
  usuario: Me | null;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
  recarregar: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Me | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setUsuario(null);
      return;
    }
    try {
      setUsuario(await api<Me>('/me'));
    } catch (erro) {
      // Só desloga se o token foi recusado. Falha de rede mantém a sessão.
      if (erro instanceof ApiError && erro.status === 401) {
        await clearToken();
        setUsuario(null);
      }
    }
  }, []);

  useEffect(() => {
    recarregar().finally(() => setCarregando(false));
  }, [recarregar]);

  const entrar = useCallback(
    async (email: string, senha: string) => {
      const resposta = await api<{ token: string }>('/auth/login', { method: 'POST', body: { email, senha } });
      await setToken(resposta.token);
      await recarregar();
    },
    [recarregar],
  );

  const sair = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Se o servidor não responder, o token local é apagado mesmo assim.
    }
    await clearToken();
    setUsuario(null);
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, carregando, entrar, sair, recarregar }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const valor = useContext(AuthContext);
  if (!valor) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return valor;
}
