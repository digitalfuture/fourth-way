export type CenterId =
  | 'intellectual'
  | 'emotional'
  | 'moving'
  | 'instinctive'
  | 'presence';

export type TabId = 'path' | 'stop' | 'journal' | 'glossary';

export interface CenterInfo {
  id: CenterId;
  name: string;
  shortName: string;
  description: string;
  signals: string;
  color: string;
  bgTint: string;
}

export interface TheoryCard {
  title: string;
  body: string[];
  metaphor?: string;
  keyTermId?: string;
  takeaway?: string;
}

export interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface CaseQuestion {
  id: string;
  scenario: string;
  question: string;
  options: QuizOption[];
}

export interface PracticeTask {
  title: string;
  durationHint: string;
  summary: string;
  steps: string[];
  anchorCue: string;
  watchFor: string;
  supportsStopTrainer?: boolean;
}

export interface HonestyOption {
  id: string;
  label: string;
  stateTag: string;
  feedback: string;
}

export interface ReflectionPrompt {
  question: string;
  honestOptions: HonestyOption[];
  notePlaceholder: string;
}

export interface Lesson {
  id: string;
  levelId: string;
  number: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  targetCenters: CenterId[];
  theory: TheoryCard[];
  cases: CaseQuestion[];
  practice: PracticeTask;
  reflection: ReflectionPrompt;
  unlockedTerms: string[];
}

export interface PlannedLessonPreview {
  number: string;
  title: string;
  subtitle: string;
}

export interface Level {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  description: string;
  status: 'available' | 'coming_soon';
  lessons: Lesson[];
  plannedLessons?: PlannedLessonPreview[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  classicName?: string;
  shortDefinition: string;
  modernExample: string;
  relatedCenter?: CenterId;
  introducedInLessonId?: string;
}

export interface StopDetails {
  body: string;
  emotion: string;
  thought: string;
}

export interface JournalEntry {
  id: string;
  createdAt: string;
  source: 'lesson' | 'stop' | 'manual';
  lessonId?: string;
  lessonTitle?: string;
  centers: CenterId[];
  stateTag: string;
  note: string;
  honestyOptionLabel?: string;
  mirrorResponse?: string;
  stopDetails?: StopDetails;
}

export interface LessonProgress {
  lessonId: string;
  theoryCompleted: boolean;
  casesCompleted: boolean;
  practiceStartedAt?: string;
  completedAt?: string;
}

export interface ReminderSettings {
  enabled: boolean;
  intervalMinutes: number;
  lastTriggeredAt?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  unlockAllLessons: boolean;
}

export interface AppState {
  version: number;
  progress: Record<string, LessonProgress>;
  journal: JournalEntry[];
  reminders: ReminderSettings;
  settings: AppSettings;
}
