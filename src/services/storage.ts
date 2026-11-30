import { AppState, CenterId, JournalEntry, LessonProgress, ReminderSettings } from '../types';

const STORAGE_KEY = 'fourth_way_app_state_v1';

export const DEFAULT_APP_STATE: AppState = {
  version: 1,
  progress: {},
  journal: [],
  reminders: {
    enabled: false,
    intervalMinutes: 45,
  },
  settings: {
    theme: 'dark',
    unlockAllLessons: false,
  },
};

/**
 * Абстракция хранилища: сейчас работает поверх localStorage,
 * а позже её можно заменить на Telegram CloudStorage или REST/Supabase API
 * без изменения компонентов интерфейса.
 */
export const storageService = {
  load(): AppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_APP_STATE;
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return {
        version: 1,
        progress: parsed.progress ?? {},
        journal: Array.isArray(parsed.journal) ? parsed.journal : [],
        reminders: {
          ...DEFAULT_APP_STATE.reminders,
          ...(parsed.reminders ?? {}),
        },
        settings: {
          ...DEFAULT_APP_STATE.settings,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return DEFAULT_APP_STATE;
    }
  },

  save(state: AppState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Игнорируем переполнение или приватный режим браузера
    }
  },

  reset(): AppState {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // noop
    }
    return DEFAULT_APP_STATE;
  },
};

/**
 * Точка расширения «Зеркало»:
 * Сейчас формирует бережный наводящий вопрос в духе Четвёртого пути локально.
 * В будущем этот интерфейс легко подключить к LLM-бэкенду для глубокого разбора записей.
 */
export function buildMirrorReflection(params: {
  note: string;
  centers: CenterId[];
  stateTag: string;
}): string {
  const lower = params.note.toLowerCase();

  if (
    lower.includes('должен') ||
    lower.includes('надо было') ||
    lower.includes('глуп') ||
    lower.includes('слаб') ||
    lower.includes('опять я')
  ) {
    return 'Зеркало: похоже, рядом с фактом проскользнула самооценка. Если убрать слова «должен» и «опять», какой сухой факт останется в кадре?';
  }

  if (params.centers.includes('emotional')) {
    return 'Зеркало: в какой точке тела эта эмоция ощущалась заметнее всего — в груди, горле, животе или в тоне голоса?';
  }

  if (params.centers.includes('intellectual')) {
    return 'Зеркало: что в этот момент делало тело, пока внимание было занято мыслями?';
  }

  if (params.centers.includes('moving')) {
    return 'Зеркало: что именно послужило спусковым крючком для этого автоматического действия?';
  }

  if (params.centers.includes('presence')) {
    return 'Зеркало: что помогло вспомнить себя в тот момент? Запомните этот «мостик» — к нему легко возвращаться.';
  }

  return 'Зеркало: ценно, что вы зафиксировали это. В следующий раз попробуйте заметить тот же момент на пару секунд раньше.';
}

export function createJournalEntry(
  input: Omit<JournalEntry, 'id' | 'createdAt' | 'mirrorResponse'>
): JournalEntry {
  const mirrorResponse =
    input.note.trim().length > 0
      ? buildMirrorReflection({
          note: input.note,
          centers: input.centers,
          stateTag: input.stateTag,
        })
      : undefined;

  return {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    mirrorResponse,
  };
}

export function isLessonUnlocked(
  lessonId: string,
  orderedLessonIds: string[],
  progress: Record<string, LessonProgress>,
  unlockAll: boolean
): boolean {
  if (unlockAll) return true;
  const idx = orderedLessonIds.indexOf(lessonId);
  if (idx <= 0) return true;
  const prevId = orderedLessonIds[idx - 1];
  return Boolean(progress[prevId]?.completedAt);
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'Только что';
  if (diffMin < 60) return `${diffMin} мин назад`;

  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isSameDay) return `Сегодня, ${timeStr}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return `Вчера, ${timeStr}`;

  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getNextReminderText(reminders: ReminderSettings): string {
  if (!reminders.enabled) return 'Отключены';
  return `Примерно каждые ${reminders.intervalMinutes} мин (со случайным сдвигом)`;
}
