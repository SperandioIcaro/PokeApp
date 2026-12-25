import axios from 'axios';
import { API_NA_NUVEM, API_URL } from '../config';
import { Box } from '../vision/framing';

// Contrato com o pokeIA (pokeIA/src/app.py):
//   GET  /health   -> { ok: true, classes: number }
//   POST /predict  <- { image: "<base64 de JPEG/PNG>", find: true }
//                  -> { status: "sucesso" | "incerto", pokemon: string | null,
//                       confidence: number (0..1), top: [{ pokemon, confidence }],
//                       found: { crop: { x, y, w, h }, outline: [[x, y]], details: [[x, y]] } | null }
//                     found: onde está o Pokémon, em 0..1 da imagem. A IA só analisou o que está em crop
//   GET  /labels   -> { labels: string[] }  (nomes que a IA conhece)
//   POST /feedback <- { image, correct, predicted, confidence }
//                  -> { file, known, hit, hits, total }  (guarda a foto para o próximo treino)
export interface Guess {
  pokemon: string;
  confidence: number;
}

export interface Prediction {
  status: 'sucesso' | 'incerto';
  pokemon: string | null;
  confidence: number;
  top: Guess[];
  found?: Found | null; // null: não achou e analisou o meio da imagem. undefined: API antiga, analisou a imagem toda
}

export interface Found {
  crop: Box;
  outline: [number, number][];
  details: [number, number][];
}

export interface Health {
  ok: boolean;
  classes: number;
}

// Sem uso, a IA da nuvem desliga e leva alguns segundos para acordar. No PC, 4 s sem resposta já é offline.
const WAKE_MS = API_NA_NUVEM ? 20000 : 4000;

let checking: Promise<Health> | null = null;

/** Confere se a IA responde. Quem chamar enquanto uma conferência está em andamento recebe a mesma resposta. */
export function checkHealth(): Promise<Health> {
  checking ??= axios
    .get<Health>(`${API_URL}/health`, { timeout: WAKE_MS })
    .then(({ data }) => data)
    .finally(() => {
      checking = null;
    });
  return checking;
}

/** Acha o Pokémon na imagem e diz qual é. */
export async function recognize(base64: string): Promise<Prediction> {
  const { data } = await axios.post<Prediction>(`${API_URL}/predict`, { image: base64, find: true }, { timeout: 20000 });
  return data;
}

export interface FeedbackResult {
  file: string;
  known: boolean; // false: a IA ainda não conhece esse Pokémon e a foto fica fora do treino
  hit: boolean;
  hits: number; // placar: quantas fotos a IA acertou...
  total: number; // ...de quantas foram respondidas
}

export async function getLabels(): Promise<string[]> {
  const { data } = await axios.get<{ labels: string[] }>(`${API_URL}/labels`, { timeout: 20000 });
  return data.labels;
}

/** Diz à IA qual era o Pokémon certo. A imagem tem que ser a mesma enviada em recognize(). */
export async function sendFeedback(base64: string, correct: string, guess: Guess): Promise<FeedbackResult> {
  const body = { image: base64, correct, predicted: guess.pokemon, confidence: guess.confidence };
  const { data } = await axios.post<FeedbackResult>(`${API_URL}/feedback`, body, { timeout: 20000 });
  return data;
}

/** Como describeError, mas avisa quando a API ainda não tem os botões Acertou/Errou. */
export function describeFeedbackError(e: unknown): string {
  if (axios.isAxiosError(e) && e.response?.status === 404) {
    return 'A IA que está no ar é a versão antiga, sem Acertou/Errou. Atualize o pokeIA.';
  }
  return describeError(e);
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
    if (API_NA_NUVEM) return 'Não consegui falar com a IA. Confira a internet do celular e tente de novo.';
    return `Não consegui falar com a API em ${API_URL}. Confira se ela está rodando, se o celular está no mesmo Wi-Fi do PC e o EXPO_PUBLIC_API_URL no .env.`;
  }
  return e instanceof Error ? e.message : 'Erro inesperado.';
}
