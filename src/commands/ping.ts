import type { CommandHandler } from '../types';

export const ping: CommandHandler = async (args, message) => {
  const latency = Date.now() - message.timestamp;
  return `Pong! 🏓 (${latency}ms)`;
};
