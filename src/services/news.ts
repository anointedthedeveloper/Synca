import axios from 'axios';
import 'dotenv/config';

export interface NewsArticle {
  title: string;
  description: string;
  source: string;
  url: string;
}

export const NewsProviders = {
  // Provider 1: NewsAPI.org
  newsApi: async (query: string): Promise<NewsArticle[]> => {
    const apiKey = process.env.NEWS_API_KEY;
    const url = query 
      ? `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&pageSize=20&apiKey=${apiKey}`
      : `https://newsapi.org/v2/top-headlines?country=us&pageSize=20&apiKey=${apiKey}`;
    
    const res = await axios.get(url);
    return res.data.articles.map((a: any) => ({
      title: a.title,
      description: a.description || a.content,
      source: a.source.name,
      url: a.url
    }));
  },

  // Provider 2: GNews.io
  gnews: async (query: string): Promise<NewsArticle[]> => {
    const apiKey = process.env.GNEWS_API_KEY;
    const url = `https://gnews.io/api/v4/${query ? 'search' : 'top-headlines'}?q=${encodeURIComponent(query || 'news')}&max=20&apikey=${apiKey}`;
    
    const res = await axios.get(url);
    return res.data.articles.map((a: any) => ({
      title: a.title,
      description: a.description,
      source: a.source.name,
      url: a.url
    }));
  },

  // Provider 3: World News API (Mediastack-like)
  worldNews: async (query: string): Promise<NewsArticle[]> => {
    const apiKey = process.env.WORLD_NEWS_API_KEY;
    // Assuming it's mediastack based on the key pattern
    const url = `http://api.mediastack.com/v1/news?access_key=${apiKey}&keywords=${encodeURIComponent(query || 'general')}&limit=20`;
    
    const res = await axios.get(url);
    return res.data.data.map((a: any) => ({
      title: a.title,
      description: a.description,
      source: a.source,
      url: a.url
    }));
  }
};
