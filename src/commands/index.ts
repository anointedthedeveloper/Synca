import type { CommandHandler } from '../types';
import { ping } from './ping';
import { help } from './help';
import { ai } from './ai';
import { news } from './news';
import { menu } from './menu';
import { livescore } from './livescore';

export const commands: Record<string, CommandHandler> = {
  ping,
  help,
  ai,
  news,
  menu,
  livescore
};
