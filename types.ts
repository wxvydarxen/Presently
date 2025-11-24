export type SessionMode = 'presentation' | 'interview';

export type AppState = 'idle' | 'in_session' | 'analyzing' | 'report';

export type FeedbackCategory = 'Content' | 'Communication' | 'Delivery' | 'Overall';

export interface FeedbackPoint {
  category: FeedbackCategory;
  score: number;
  comment: string;
  strengths: string;
  areasForImprovement: string;
}

export interface FinalReport {
  overallScore: number;
  summary: string;
  feedbackPoints: FeedbackPoint[];
  transcript: string;
  fillerWordCount?: { [key: string]: number };
}
