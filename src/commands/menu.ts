import type { CommandHandler } from '../types';

export const menu: CommandHandler = async () => {
  return `📜 *Synca Bot Menu* 📜

Available Commands:
/ping - Check bot connectivity
/menu - Show this command menu
/help - Get help and info
/ai <text> - Talk to AI (Gemini/OpenAI)
/news <topic> - Get latest news
/livescore - Get live football scores

_Tip: Use commands starting with /_`;
};
