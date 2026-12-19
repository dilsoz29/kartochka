export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorPayload {
  error: {
    code: ApiErrorCode | string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  reminderTime: string;
  remindersEnabled: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
}

export interface MeResponse {
  user: UserProfile;
  streak: number;
}

export const DECK_CATEGORIES = [
  'Ingliz tili',
  'Rus tili',
  'Koreys tili',
  'Turk tili',
  'Nemis tili',
  'Boshqa',
] as const;

export type DeckCategory = (typeof DECK_CATEGORIES)[number];

export interface DeckWithStats {
  id: number;
  userId: number;
  title: string;
  description: string;
  category: DeckCategory | string;
  color: string;
  dailyGoal: number;
  reminderTime: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  wordCount: number;
  dueCount: number;
  masteredCount: number;
  accuracy: number;
}

export interface WordItem {
  id: number;
  deckId: number;
  term: string;
  translation: string;
  example: string;
  level: number;
  correctCount: number;
  wrongCount: number;
  nextReviewDate: string;
  lastReviewedAt: string | null;
  createdAt: string;
}

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: ListMeta;
}

export interface SingleResponse<T> {
  data: T;
}

export interface WeeklyStatItem {
  date: string;
  label: string;
  count: number;
  known: number;
  unknown: number;
}

export interface LevelStatItem {
  level: number;
  count: number;
}

export interface DeckMasteryItem {
  id: number;
  title: string;
  color: string;
  category: string;
  wordCount: number;
  masteredCount: number;
  masteryPercent: number;
  accuracy: number;
}

export interface DashboardStats {
  todayReviewed: number;
  todayGoal: number;
  streak: number;
  totalWords: number;
  totalDue: number;
  totalMastered: number;
  averageAccuracy: number;
  weekly: WeeklyStatItem[];
  levelDistribution: LevelStatItem[];
  decks: DeckMasteryItem[];
}

export interface ReminderItem {
  id: number;
  userId: number;
  title: string;
  message: string;
  deckId: number | null;
  isRead: boolean;
  dueDate: string;
  createdAt: string;
}

export interface RemindersListResponse {
  data: ReminderItem[];
  meta: {
    unreadCount: number;
    total: number;
  };
}
