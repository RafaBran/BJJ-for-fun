import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';

// Busca um recurso da API e expõe estado de carregamento, erro e recarga.
export function useApi<T>(caminho: string | null) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    if (!caminho) return;
    setCarregando(true);
    setErro(null);
    try {
      setDados(await api<T>(caminho));
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro inesperado');
    } finally {
      setCarregando(false);
    }
  }, [caminho]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return { dados, erro, carregando, recarregar: carregar, setDados };
}
