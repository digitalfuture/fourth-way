interface TelegramBackButton {
  isVisible: boolean;
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

interface TelegramHapticFeedback {
  impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  selectionChanged: () => void;
}

interface TelegramWebAppInstance {
  initData: string;
  colorScheme?: 'light' | 'dark';
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  BackButton?: TelegramBackButton;
  HapticFeedback?: TelegramHapticFeedback;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

function getWebApp(): TelegramWebAppInstance | null {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp;
  // Вне Telegram скрипт создаёт пустой объект с пустым initData
  if (!tg || !tg.initData) return null;
  return tg;
}

export const telegramService = {
  isMiniApp(): boolean {
    return getWebApp() !== null;
  },

  init(): 'dark' | 'light' | null {
    const tg = getWebApp();
    if (!tg) return null;
    try {
      tg.ready();
      tg.expand();
      return tg.colorScheme ?? null;
    } catch {
      return null;
    }
  },

  syncTheme(theme: 'dark' | 'light'): void {
    const tg = getWebApp();
    if (!tg) return;
    const bg = theme === 'dark' ? '#12110f' : '#f5f1e8';
    try {
      tg.setHeaderColor?.(bg);
      tg.setBackgroundColor?.(bg);
    } catch {
      // Старые версии Telegram могут не поддерживать setHeaderColor
    }
  },

  hapticImpact(style: 'light' | 'medium' | 'soft' = 'light'): void {
    const tg = getWebApp();
    try {
      tg?.HapticFeedback?.impactOccurred(style);
    } catch {
      // noop
    }
  },

  hapticSuccess(): void {
    const tg = getWebApp();
    try {
      tg?.HapticFeedback?.notificationOccurred('success');
    } catch {
      // noop
    }
  },

  bindBackButton(visible: boolean, onBack: () => void): () => void {
    const tg = getWebApp();
    const btn = tg?.BackButton;
    if (!btn) return () => {};

    try {
      if (visible) {
        btn.show();
        btn.onClick(onBack);
      } else {
        btn.hide();
      }
    } catch {
      // noop
    }

    return () => {
      try {
        btn.offClick(onBack);
      } catch {
        // noop
      }
    };
  },
};
