
export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Attachment {
  id: string;
  type: 'image' | 'file' | 'video';
  mimeType: string;
  url: string; // Preview URL (blob)
  base64?: string; // For API sending
  name?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  mode?: GenerationMode; // Track which mode generated this message
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  lastUpdatedAt: number;
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark'
}

export type Persona = 'friendly' | 'professional' | 'concise' | 'detailed';

export enum GenerationMode {
  FAST = 'fast',      // Gemini 3 Flash
  DEEP = 'deep',      // Gemini 3 Pro + Thinking
  IMAGE = 'image',    // Gemini 2.5 Flash Image
  VIDEO = 'video'     // Veo
}
