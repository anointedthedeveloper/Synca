import type { IProvider, SyncaMessage } from './types';
import { CommandRouter } from './router';

export class MessageHandler {
  constructor(private provider: IProvider) {}

  async handle(payload: any) {
    const message = this.provider.normalize(payload);
    
    if (!message || !message.text) return;

    // Logic for group chat filtering
    if (message.isGroup) {
      // For MVP, we only respond if it starts with /
      // Future: Add bot mention check here
      if (!message.text.startsWith('/')) return;
    } else {
      // In private chat, we only respond to commands for now as per MVP
      if (!message.text.startsWith('/')) return;
    }

    try {
      const response = await CommandRouter.execute(message);
      if (response) {
        await this.provider.sendText(message.chatId, response);
      }
    } catch (error) {
      console.error('Error handling message:', error);
      await this.provider.sendText(message.chatId, 'Sorry, something went wrong while processing your request.');
    }
  }
}
