import { GeminiModel, ModelConfig } from './types';

export const MODELS: ModelConfig[] = [
  {
    id: GeminiModel.FLASH,
    name: 'Gray (Fast)',
    description: 'Respostas rápidas via Webhook.'
  },
  {
    id: GeminiModel.PRO,
    name: 'Gray (Pro)',
    description: 'Modo avançado.'
  }
];

export const DEFAULT_MODEL = GeminiModel.FLASH;

export const INITIAL_GREETING = "Olá! Sou o Gray. Como posso ajudar você hoje?";
export const WEBHOOK_URL = "https://webhook.servidornivelo.shop/webhook/9a6dd061-ff82-43ae-bd7b-f3f421f14c69";