export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  image?: string;
}

export interface UserStats {
  xp: number;
  level: number;
  badges: Badge[];
  dailyTasks: DailyTask[];
  knowledgeMap: Record<string, number>; // topic -> proficiency (0-100)
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: number;
}

export interface DailyTask {
  id: string;
  title: string;
  completed: boolean;
  reward: number;
}

export const MATH_TOPICS = [
  "Số tự nhiên",
  "Số nguyên",
  "Phân số",
  "Số thập phân",
  "Hình học trực quan",
  "Hình học phẳng",
  "Tính toán xác suất"
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface QuizInfo {
  topic: string;
  questions: QuizQuestion[];
}
