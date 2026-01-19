export interface SyncaMessage {
  id: string;
  from: string;
  chatId: string;
  text: string;
  timestamp: number;
  isGroup: boolean;
  participant?: string;
}

export interface IProvider {
  name: string;
  normalize(payload: any): SyncaMessage | null;
  sendText(chatId: string, text: string): Promise<void>;
}

export type CommandHandler = (args: string[], message: SyncaMessage) => Promise<string | null>;
