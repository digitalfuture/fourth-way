import React from 'react';
import { BookOpen, Compass, Library, LucideIcon, PauseCircle } from 'lucide-react';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  remindersActive: boolean;
}

const NAV_ITEMS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'path', label: 'Путь', icon: Compass },
  { id: 'stop', label: 'Стоп', icon: PauseCircle },
  { id: 'journal', label: 'Дневник', icon: BookOpen },
  { id: 'glossary', label: 'Словарь', icon: Library },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  remindersActive,
}) => {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => onChangeTab(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={20} />
            <span>{label}</span>
            {id === 'stop' && remindersActive && <span className="nav-dot" title="Напоминания активны" />}
          </button>
        );
      })}
    </nav>
  );
};
