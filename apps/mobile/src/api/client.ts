import { API_URL } from '../config';
import { apagarToken, gravarToken, lerToken } from '../auth/armazenamento';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const getToken = lerToken;
export const setToken = gravarToken;
export const clearToken = apagarToken;

type Opcoes = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown };

export async function api<T>(caminho: string, { method = 'GET', body }: Opcoes = {}): Promise<T> {
  const token = await getToken();

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method,
      headers: {
        // Só informa JSON quando há corpo: o Fastify recusa DELETE com Content-Type JSON e corpo vazio.
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique a rede e o endereço da API.');
  }

  if (resposta.status === 204) return undefined as T;

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const mensagem = dados.detalhes?.[0]?.message ?? dados.erro ?? 'Erro inesperado';
    throw new ApiError(resposta.status, mensagem);
  }
  return dados as T;
}
