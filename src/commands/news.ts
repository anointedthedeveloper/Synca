import type { CommandHandler } from '../types';
import { NewsProviders } from '../services/news';
import { SessionManager } from '../services/session';

export const news: CommandHandler = async (args, message) => {
  const session = SessionManager.get(message.chatId);
  const query = args.join(' ');

  // Handle "next" pagination
  if (query.toLowerCase() === 'next') {
    if (session.newsArticles.length === 0) return 'No news to paginate. Start a search first.';
    session.newsPage++;
    return formatPage(session);
  }

  // Handle article selection (e.g., /news 1)
  const selection = parseInt(query);
  if (!isNaN(selection)) {
    const article = session.newsArticles[selection - 1];
    if (!article) return 'Invalid selection.';
    return `*${article.title}*\n\n${article.description || 'No description available.'}\n\nRead more: ${article.url}`;
  }

  // New search or repeated prompt alternation
  let providerIndex = session.lastNewsService;
  if (query === session.lastPrompt) {
    providerIndex = (providerIndex + 1) % 3; // Alternate between 3 providers
  } else {
    providerIndex = 0; // Reset to first provider for new queries
  }

  const providers = [NewsProviders.newsApi, NewsProviders.gnews, NewsProviders.worldNews];
  const serviceNames = ['NewsAPI', 'GNews', 'WorldNews'];

  try {
    const articles = await providers[providerIndex]!(query);
    SessionManager.update(message.chatId, {
      newsArticles: articles,
      newsPage: 0,
      lastPrompt: query,
      lastNewsService: providerIndex
    });

    return `*News via ${serviceNames[providerIndex]}*\n\n` + formatPage(SessionManager.get(message.chatId));
  } catch (err) {
    console.error(`News Service ${serviceNames[providerIndex]} failed:`, err);
    return `Failed to fetch news from ${serviceNames[providerIndex]}. Try again or use /news next.`;
  }
};

function formatPage(session: any) {
  const start = session.newsPage * 5;
  const pageArticles = session.newsArticles.slice(start, start + 5);
  
  if (pageArticles.length === 0) return 'End of results.';

  return pageArticles.map((a: any, i: number) => 
    `${start + i + 1}. *${a.title}*\nSource: ${a.source}\n`
  ).join('\n') + `\n_Type "/news next" for more or "/news <number>" for details._`;
}
