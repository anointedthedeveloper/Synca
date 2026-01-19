import type { IProvider, SyncaMessage } from '../types';

export class MockProvider implements IProvider {
  name = 'MockProvider';

  normalize(payload: any): SyncaMessage | null {
    if (!payload.text || !payload.from) return null;
    
    return {
      id: Math.random().toString(36).substring(7),
      from: payload.from,
      chatId: payload.chatId || payload.from,
      text: payload.text,
      timestamp: Date.now(),
      isGroup: !!payload.isGroup
    };
  }

  async sendText(chatId: string, text: string): Promise<void> {
    console.log(`[MockProvider] Sending to ${chatId}: ${text}`);
  }
}
