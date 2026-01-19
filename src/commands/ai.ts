import type { CommandHandler } from '../types';
import { AIService } from '../services/ai';

export const ai: CommandHandler = async (args) => {
  const prompt = args.join(' ');
  if (!prompt) return 'Please provide a prompt for the AI.';

  try {
    return await AIService.ask(prompt);
  } catch (err) {
    return 'AI is currently unavailable.';
  }
};
