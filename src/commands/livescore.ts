import type { CommandHandler } from '../types';
import { LivescoreService } from '../services/livescore';

export const livescore: CommandHandler = async () => {
  return await LivescoreService.getInPlay();
};
