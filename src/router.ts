import type { SyncaMessage } from './types';
import { commands } from './commands';

export const CommandRouter = {
  execute: async (message: SyncaMessage): Promise<string | null> => {
    const text = message.text.trim();
    if (!text.startsWith('/')) return null;

    const [rawCommand, ...args] = text.slice(1).split(/\s+/);
    const commandName = rawCommand.toLowerCase();
    
    const handler = commands[commandName];
    if (!handler) {
      return 'Unknown command. Type /help to see available commands.';
    }

    return await handler(args, message);
  }
};
