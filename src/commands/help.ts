import type { CommandHandler } from '../types';

export const help: CommandHandler = async () => {
  return 'Available commands:\n/ping - Check if I am alive\n/help - Show this message\n/ai <text> - Talk to the AI (Gemini)\n/news <topic> - Get latest news\n/livescore - Get live football scores';
};
