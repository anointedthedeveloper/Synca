import axios from 'axios';
import 'dotenv/config';

export const LivescoreService = {
  getInPlay: async (): Promise<string> => {
    try {
      const apiKey = process.env.SPORTMONKS_API_KEY;
      const url = `https://api.sportmonks.com/v3/football/livescores/inplay?api_token=${apiKey}&include=participants;scores;league`;
      
      const res = await axios.get(url);
      const games = res.data.data;

      if (!games || games.length === 0) {
        return '⚽ No live matches are currently in play.';
      }

      return games.map((game: any) => {
        // More robust extraction of home/away names
        const home = game.participants?.find((p: any) => p.meta?.location === 'home')?.name || 'Home';
        const away = game.participants?.find((p: any) => p.meta?.location === 'away')?.name || 'Away';
        
        // Extract CURRENT score
        const scoreObj = game.scores?.find((s: any) => s.description === 'CURRENT')?.score || { home: 0, away: 0 };
        const league = game.league?.name || 'Unknown League';
        
        // Include minute if available
        const minute = game.minute ? `[${game.minute}']` : '';
        
        return `⚽ *${home} ${scoreObj.home} - ${scoreObj.away} ${away}* ${minute}\n🏆 _${league}_\n`;
      }).join('\n');
    } catch (error: any) {
      console.error('Livescore Error:', error.response?.data || error.message);
      return '❌ Failed to fetch livescores. Please verify your Sportmonks API key permissions.';
    }
  }
};
