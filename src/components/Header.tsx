import React, { useState, useRef, useEffect } from 'react';
import { Download, Moon, Settings, Sun, RotateCcw } from 'lucide-react';
import { AppSettings } from '../types';

interface HeaderProps {
  settings: AppSettings;
  canInstallPwa: boolean;
  isTelegram: boolean;
  onInstallPwa: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onBrandClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  canInstallPwa,
  isTelegram,
  onInstallPwa,
  onUpdateSettings,
  onResetAll,
  onBrandClick,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      setConfirmReset(false);
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <header className="app-header">
      <button className="brand" onClick={onBrandClick} type="button">
        <span className="brand-mark" aria-hidden="true">
          {/* Геометрическая эмблема в духе Четвёртого пути: круг, треугольник и точка внимания */}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.5" />
            <polygon
              points="12,3.5 19.3,16.2 4.7,16.2"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="none"
            />
            <circle cx="12" cy="12.2" r="1.8" fill="currentColor" />
          </svg>
        </span>
        <span>
          <div className="brand-title">Четвёртый путь</div>
          <div className="brand-subtitle">
            {isTelegram ? 'Telegram · Школа внимания' : 'Школа внимания'}
          </div>
        </span>
      </button>

      <div className="header-actions" ref={popoverRef}>
        <button
          type="button"
          className="icon-btn"
          aria-label="Переключить тему"
          title={settings.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          onClick={() =>
            onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
        >
          {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          aria-label="Настройки"
          title="Настройки"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <Settings size={17} />
        </button>

        {menuOpen && (
          <div className="settings-popover" role="dialog" aria-label="Настройки приложения">
            <p className="settings-title">Настройки практики</p>

            <div className="settings-row">
              <div>
                <div className="settings-row-label">Свободный доступ</div>
                <div className="settings-row-hint">
                  Открыть все 16 уроков сразу без последовательной блокировки
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.unlockAllLessons}
                data-checked={settings.unlockAllLessons}
                className="toggle-switch"
                onClick={() =>
                  onUpdateSettings({ unlockAllLessons: !settings.unlockAllLessons })
                }
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            {canInstallPwa && !isTelegram && (
              <>
                <div className="divider" />
                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => {
                    onInstallPwa();
                    setMenuOpen(false);
                  }}
                >
                  <Download size={15} />
                  Установить приложение (PWA)
                </button>
              </>
            )}

            <div className="divider" />

            {!confirmReset ? (
              <button
                type="button"
                className="btn btn-danger-ghost btn-full"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={15} />
                Сбросить прогресс и дневник
              </button>
            ) : (
              <div className="stack-sm">
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Точно удалить прогресс и все записи дневника?
                </span>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    style={{ flex: 1 }}
                    onClick={() => {
                      onResetAll();
                      setMenuOpen(false);
                    }}
                  >
                    Да, сбросить
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
                    onClick={() => setConfirmReset(false)}
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
