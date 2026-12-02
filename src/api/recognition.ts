import axios from 'axios';
import { API_URL } from '../config';

// Contrato com o pokeIA (pokeIA/src/app.py):
//   GET  /health   -> { ok: true, classes: number }
//   POST /predict  <- { image: "<base64 de JPEG/PNG>" }
//                  -> { status: "sucesso" | "incerto", pokemon: string | null,
//                       confidence: number (0..1), top: [{ pokemon, confidence }] }
export interface Guess {
  pokemon: string;
  confidence: number;
}

export interface Prediction {
  status: 'sucesso' | 'incerto';
  pokemon: string | null;
  confidence: number;
  top: Guess[];
}

export interface Health {
  ok: boolean;
  classes: number;
}

export async function checkHealth(): Promise<Health> {
  const { data } = await axios.get<Health>(`${API_URL}/health`, { timeout: 4000 });
  return data;
}

export async function recognize(base64: string): Promise<Prediction> {
  const { data } = await axios.post<Prediction>(`${API_URL}/predict`, { image: base64 }, { timeout: 20000 });
  return data;
}

/** true se o erro veio da comunicação com a API (rede fora, timeout ou resposta de erro). */
export function isApiError(e: unknown): boolean {
  return axios.isAxiosError(e);
}

/** Mensagem amigável para o usuário, separando "servidor inacessível" de "servidor respondeu erro". */
export function describeError(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (e.response) {
      const detail = (e.response.data as { detail?: string } | undefined)?.detail;
      return `A API respondeu com erro ${e.response.status}${detail ? `: ${detail}` : '.'}`;
    }
    return `Não consegui falar com a API em ${API_URL}. Confira se ela está rodando, se o celular está no mesmo Wi-Fi do PC e o EXPO_PUBLIC_API_URL no .env.`;
  }
  return e instanceof Error ? e.message : 'Erro inesperado.';
}
