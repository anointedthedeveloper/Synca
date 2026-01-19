export interface SessionState {
  lastCommand: string;
  lastPrompt: string;
  lastNewsService: number; // 0, 1, 2 for cycling
  newsArticles: any[];
  newsPage: number;
}

const sessions: Record<string, SessionState> = {};

export const SessionManager = {
  get: (chatId: string): SessionState => {
    if (!sessions[chatId]) {
      sessions[chatId] = {
        lastCommand: '',
        lastPrompt: '',
        lastNewsService: 0,
        newsArticles: [],
        newsPage: 0
      };
    }
    return sessions[chatId]!;
  },
  update: (chatId: string, updates: Partial<SessionState>) => {
    const session = SessionManager.get(chatId);
    Object.assign(session, updates);
  }
};
