import React, { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import {
  AppSettings,
  AppState,
  CenterId,
  JournalEntry,
  Lesson,
  LessonProgress,
  ReminderSettings,
  StopDetails,
  TabId,
} from './types';
import { createJournalEntry, storageService } from './services/storage';
import { playGentleBell } from './services/chime';
import { telegramService } from './services/telegram';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { PathView } from './components/PathView';
import { LessonFlow } from './components/LessonFlow';
import { StopTrainer } from './components/StopTrainer';
import { JournalView } from './components/JournalView';
import { GlossaryView } from './components/GlossaryView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => storageService.load());
  const [activeTab, setActiveTab] = useState<TabId>('path');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [stopBannerVisible, setStopBannerVisible] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isTelegram] = useState<boolean>(() => telegramService.isMiniApp());

  // Initialize Telegram Mini App if opened inside Telegram
  useEffect(() => {
    const tgScheme = telegramService.init();
    if (tgScheme) {
      telegramService.syncTheme(state.settings.theme);
    }
  }, []);

  // Listen for PWA install prompt (Chrome / Edge / Android)
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Sync Telegram native BackButton when inside a lesson
  useEffect(() => {
    return telegramService.bindBackButton(Boolean(activeLesson), () => {
      setActiveLesson(null);
    });
  }, [activeLesson]);

  // Sync theme to document root, Telegram chrome & persist state
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.settings.theme === 'dark' ? '#12110f' : '#f5f1e8'
      );
    }
    telegramService.syncTheme(state.settings.theme);
    storageService.save(state);
  }, [state]);

  const triggerStopSignal = useCallback(() => {
    playGentleBell();
    telegramService.hapticImpact('medium');
    setStopBannerVisible(true);

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('Стоп · Школа внимания', {
          body: 'Замри на 10 секунд. Где сейчас твоё внимание? Что чувствует тело?',
        });
      } catch {
        // noop
      }
    }

    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        lastTriggeredAt: new Date().toISOString(),
      },
    }));
  }, []);

  // Randomized Stop-shock scheduler while tab is active
  useEffect(() => {
    if (!state.reminders.enabled) return;

    const baseMs = state.reminders.intervalMinutes * 60 * 1000;
    // Случайный разброс от 0.75x до 1.25x, чтобы избежать привыкания
    const jitterFactor = 0.75 + Math.random() * 0.5;
    const delayMs = Math.max(60_000, Math.round(baseMs * jitterFactor));

    const timerId = window.setTimeout(() => {
      triggerStopSignal();
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    state.reminders.enabled,
    state.reminders.intervalMinutes,
    state.reminders.lastTriggeredAt,
    triggerStopSignal,
  ]);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdateReminders = (patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminders: { ...prev.reminders, ...patch },
    }));
  };

  const handleResetAll = () => {
    const clean = storageService.reset();
    setState(clean);
    setActiveLesson(null);
    setActiveTab('path');
  };

  const handleMarkLessonStep = (lessonId: string, patch: Partial<LessonProgress>) => {
    telegramService.hapticImpact('light');
    setState((prev) => {
      const existing: LessonProgress = prev.progress[lessonId] ?? {
        lessonId,
        theoryCompleted: false,
        casesCompleted: false,
      };
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [lessonId]: { ...existing, ...patch },
        },
      };
    });
  };

  const handleCompleteLesson = (params: {
    lesson: Lesson;
    centers: CenterId[];
    stateTag: string;
    honestyOptionLabel: string;
    note: string;
  }): JournalEntry => {
    telegramService.hapticSuccess();
    const entry = createJournalEntry({
      source: 'lesson',
      lessonId: params.lesson.id,
      lessonTitle: params.lesson.title,
      centers: params.centers,
      stateTag: params.stateTag,
      honestyOptionLabel: params.honestyOptionLabel,
      note: params.note,
    });

    setState((prev) => {
      const existing: LessonProgress = prev.progress[params.lesson.id] ?? {
        lessonId: params.lesson.id,
        theoryCompleted: true,
        casesCompleted: true,
      };
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [params.lesson.id]: {
            ...existing,
            theoryCompleted: true,
            casesCompleted: true,
            completedAt: new Date().toISOString(),
          },
        },
        journal: [entry, ...prev.journal],
      };
    });

    return entry;
  };

  const handleSaveStopEntry = (params: {
    centers: CenterId[];
    stateTag: string;
    note: string;
    stopDetails: StopDetails;
  }) => {
    telegramService.hapticSuccess();
    const entry = createJournalEntry({
      source: 'stop',
      centers: params.centers,
      stateTag: params.stateTag,
      note: params.note,
      stopDetails: params.stopDetails,
    });

    setState((prev) => ({
      ...prev,
      journal: [entry, ...prev.journal],
    }));
  };

  const handleAddManualEntry = (params: {
    centers: CenterId[];
    stateTag: string;
    note: string;
  }) => {
    telegramService.hapticSuccess();
    const entry = createJournalEntry({
      source: 'manual',
      centers: params.centers,
      stateTag: params.stateTag,
      note: params.note,
    });

    setState((prev) => ({
      ...prev,
      journal: [entry, ...prev.journal],
    }));
  };

  const handleDeleteJournalEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.filter((item) => item.id !== id),
    }));
  };

  const handleChangeTab = (tab: TabId) => {
    telegramService.hapticImpact('soft');
    setActiveTab(tab);
    if (tab !== 'path') {
      setActiveLesson(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLesson = (lesson: Lesson) => {
    telegramService.hapticImpact('light');
    setActiveTab('path');
    setActiveLesson(lesson);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell">
      <Header
        settings={state.settings}
        canInstallPwa={Boolean(installPrompt)}
        isTelegram={isTelegram}
        onInstallPwa={handleInstallPwa}
        onUpdateSettings={handleUpdateSettings}
        onResetAll={handleResetAll}
        onBrandClick={() => {
          setActiveLesson(null);
          setActiveTab('path');
        }}
      />

      {stopBannerVisible && (
        <div className="stop-banner" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Стоп · Где сейчас внимание?</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Замри на 5 секунд. Заметь позу, эмоцию и последнюю мысль.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '7px 11px', fontSize: 12.5 }}
              onClick={() => {
                setStopBannerVisible(false);
                setActiveLesson(null);
                setActiveTab('stop');
              }}
            >
              Пауза
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 30, height: 30 }}
              aria-label="Закрыть"
              onClick={() => setStopBannerVisible(false)}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <main className="app-main">
        {activeTab === 'path' &&
          (activeLesson ? (
            <LessonFlow
              key={activeLesson.id}
              lesson={activeLesson}
              progress={state.progress[activeLesson.id]}
              onBackToPath={() => setActiveLesson(null)}
              onMarkStep={handleMarkLessonStep}
              onCompleteLesson={handleCompleteLesson}
              onOpenStopTrainer={() => {
                setActiveLesson(null);
                setActiveTab('stop');
              }}
              onOpenNextLesson={(nextLesson) => {
                setActiveLesson(nextLesson);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <PathView
              progress={state.progress}
              journal={state.journal}
              unlockAllLessons={state.settings.unlockAllLessons}
              onSelectLesson={handleSelectLesson}
              onOpenStop={() => handleChangeTab('stop')}
            />
          ))}

        {activeTab === 'stop' && (
          <StopTrainer
            reminders={state.reminders}
            onUpdateReminders={handleUpdateReminders}
            onTestReminder={triggerStopSignal}
            onSaveStopEntry={handleSaveStopEntry}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            entries={state.journal}
            onAddManualEntry={handleAddManualEntry}
            onDeleteEntry={handleDeleteJournalEntry}
          />
        )}

        {activeTab === 'glossary' && <GlossaryView progress={state.progress} />}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        remindersActive={state.reminders.enabled}
      />
    </div>
  );
};

export default App;
