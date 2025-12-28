
export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  updated_at: string; // Mudado de updatedAt (number) para updated_at (string) para bater com o DB
}

export enum GeminiModel {
  FLASH = 'gemini-flash-latest',
  PRO = 'gemini-3-pro-preview'
}

export interface ModelConfig {
  id: GeminiModel;
  name: string;
  description: string;
}

export type ViewMode = 'chat' | 'social';

export interface Attachment {
  name: string;
  type: 'image' | 'file';
  url?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username?: string;
  bio: string;
  role: string;
  location?: string;
  avatar_color: string;
  joined_at: string;
}

export interface SocialPost {
  id: string;
  user_id: string;
  content: string;
  author_name: string;
  likes: number;
  created_at: string;
  attachment?: Attachment;
}

export interface SocialComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  author_name: string;
  created_at: string;
  likes?: number;
}
