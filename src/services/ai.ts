import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import 'dotenv/config';

// xAI (Grok) Client
const xai = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: 'https://api.x.ai/v1'
});

// OpenRouter Client (For reliable Free models)
const openrouter = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
  defaultHeaders: {
    'HTTP-Referer': 'https://github.com/synca-bot', // Optional
    'X-Title': 'Synca Bot', // Optional
  }
});

const deepseek = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com'
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const AIService = {
  ask: async (prompt: string): Promise<string> => {
    // 1. Try xAI (Grok)
    try {
      if (process.env.XAI_API_KEY && !process.env.XAI_API_KEY.includes('your_')) {
        const response = await xai.chat.completions.create({
          model: 'grok-2-latest',
          messages: [{ role: 'user', content: prompt }],
        });
        return response.choices[0]?.message.content || 'No response from Grok.';
      }
    } catch (err: any) {
      console.error('xAI (Grok) Error:', err.message);
    }

    // 2. Try OpenRouter (Highly Recommended for Free Models)
    try {
      if (process.env.OPENROUTER_API_KEY && !process.env.OPENROUTER_API_KEY.includes('your_')) {
        const response = await openrouter.chat.completions.create({
          model: 'google/gemini-2.0-flash-exp:free', // Using a free model
          messages: [{ role: 'user', content: prompt }],
        });
        return response.choices[0]?.message.content || 'No response from OpenRouter.';
      }
    } catch (err: any) {
      console.error('OpenRouter Error:', err.message);
    }

    // 3. Try Gemini (Fallback)
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (gemErr: any) {
      console.error('Gemini 1.5 Error:', gemErr.message);
      
      // Final Fallbacks (DeepSeek / OpenAI)
      try {
        const response = await deepseek.chat.completions.create({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
        });
        return response.choices[0]?.message.content || 'No response from DeepSeek.';
      } catch (dsErr: any) {
        try {
          const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
          });
          return response.choices[0]?.message.content || 'No response from OpenAI.';
        } catch (oaErr: any) {
          throw new Error('All AI services failed. Please check your OpenRouter or Gemini keys.');
        }
      }
    }
  }
};
