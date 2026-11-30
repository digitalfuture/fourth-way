import React from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Lock,
  PauseCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import { ALL_LESSONS, LEVELS } from '../data/levels';
import { CENTERS } from '../data/centers';
import { JournalEntry, Lesson, LessonProgress } from '../types';
import { isLessonUnlocked } from '../services/storage';

interface PathViewProps {
  progress: Record<string, LessonProgress>;
  journal: JournalEntry[];
  unlockAllLessons: boolean;
  onSelectLesson: (lesson: Lesson) => void;
  onOpenStop: () => void;
}

export const PathView: React.FC<PathViewProps> = ({
  progress,
  journal,
  unlockAllLessons,
  onSelectLesson,
  onOpenStop,
}) => {
  const orderedIds = ALL_LESSONS.map((l) => l.id);
  const completedCount = ALL_LESSONS.filter((l) => Boolean(progress[l.id]?.completedAt)).length;
  const totalAvailable = ALL_LESSONS.length;
  const progressPercent = Math.round((completedCount / totalAvailable) * 100);

  const nextLesson =
    ALL_LESSONS.find((l) => !progress[l.id]?.completedAt) ?? ALL_LESSONS[ALL_LESSONS.length - 1];

  const stopCount = journal.filter((entry) => entry.source === 'stop').length;

  return (
    <div className="stack-md" style={{ gap: 24 }}>
      {/* Hero Summary */}
      <section className="hero-card">
        <div className="hero-top">
          <div>
            <p className="section-kicker">
              {completedCount === 0
                ? 'Начало пути'
                : completedCount === totalAvailable
                ? 'Базовые уровни пройдены'
                : `Следующий шаг · Урок ${nextLesson.number}`}
            </p>
            <h1 className="hero-title">
              {completedCount === 0
                ? 'Увидеть себя наяву'
                : completedCount === totalAvailable
                ? 'Практика продолжается в жизни'
                : nextLesson.title}
            </h1>
          </div>
        </div>

        <p className="muted-text" style={{ fontSize: 14 }}>
          {completedCount === 0
            ? 'Четвёртый путь не требует уходить от обычной жизни. Мы учимся пробуждать внимание прямо среди работы, дел и привычек — шаг за шагом.'
            : completedCount === totalAvailable
            ? 'Вы прошли все готовые уроки первых двух ступеней. Возвращайтесь к упражнениям, делайте «Стоп-паузы» и ведите дневник наблюдений.'
            : nextLesson.subtitle}
        </p>

        <div className="stack-sm">
          <div className="row-between" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            <span>Прогресс по доступным ступеням</span>
            <span>
              {completedCount} из {totalAvailable} уроков ({progressPercent}%)
            </span>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-box">
            <div className="stat-value">
              {completedCount}/{totalAvailable}
            </div>
            <div className="stat-label">Уроков пройдено</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{journal.length}</div>
            <div className="stat-label">Наблюдений</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{stopCount}</div>
            <div className="stat-label">«Стоп»-пауз</div>
          </div>
        </div>

        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: '1 1 200px' }}
            onClick={() => onSelectLesson(nextLesson)}
          >
            {completedCount === 0 ? 'Начать с урока 1.1' : `Открыть урок ${nextLesson.number}`}
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: '1 1 160px' }}
            onClick={onOpenStop}
          >
            <PauseCircle size={16} />
            Сделать «Стоп»
          </button>
        </div>
      </section>

      {/* Levels Roadmap */}
      {LEVELS.map((level) => {
        const levelCompletedCount = level.lessons.filter(
          (l) => Boolean(progress[l.id]?.completedAt)
        ).length;

        return (
          <section key={level.id} className="level-section">
            <div className="level-header">
              <div>
                <div className="level-index">Уровень {level.index}</div>
                <h2 className="level-title">{level.title}</h2>
                <p className="level-desc">{level.description}</p>
              </div>
              {level.status === 'available' ? (
                <span className="chip chip-accent" style={{ flexShrink: 0 }}>
                  {levelCompletedCount}/{level.lessons.length}
                </span>
              ) : (
                <span className="chip" style={{ flexShrink: 0 }}>
                  <Sparkles size={12} />В разработке
                </span>
              )}
            </div>

            {level.status === 'available' ? (
              <div className="lesson-list">
                {level.lessons.map((lesson) => {
                  const lessonProg = progress[lesson.id];
                  const isCompleted = Boolean(lessonProg?.completedAt);
                  const isUnlocked = isLessonUnlocked(
                    lesson.id,
                    orderedIds,
                    progress,
                    unlockAllLessons
                  );
                  const isCurrent = isUnlocked && !isCompleted && nextLesson.id === lesson.id;
                  const inPractice = Boolean(lessonProg?.practiceStartedAt && !isCompleted);

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={!isUnlocked}
                      className={`lesson-card ${isCompleted ? 'completed' : ''} ${
                        isCurrent ? 'current' : ''
                      } ${!isUnlocked ? 'locked' : ''}`}
                      onClick={() => isUnlocked && onSelectLesson(lesson)}
                    >
                      <span className="lesson-status-icon" aria-hidden="true">
                        {isCompleted ? (
                          <Check size={18} />
                        ) : !isUnlocked ? (
                          <Lock size={16} />
                        ) : (
                          <Play size={16} style={{ marginLeft: 2 }} />
                        )}
                      </span>

                      <div className="lesson-info">
                        <div className="lesson-meta">
                          <span>Урок {lesson.number}</span>
                          <span>·</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} /> {lesson.estimatedMinutes} мин
                          </span>
                          {inPractice && (
                            <span className="chip chip-accent" style={{ padding: '1px 7px', fontSize: 11 }}>
                              В практике
                            </span>
                          )}
                        </div>
                        <h3 className="lesson-name">{lesson.title}</h3>
                        <p className="lesson-sub">{lesson.subtitle}</p>
                        <div className="row-wrap" style={{ marginTop: 8, gap: 6 }}>
                          {lesson.targetCenters.map((cid) => (
                            <span
                              key={cid}
                              className="center-pill"
                              style={{ padding: '2px 8px', fontSize: 11 }}
                            >
                              <span
                                className="center-dot"
                                style={{ backgroundColor: CENTERS[cid].color }}
                              />
                              {CENTERS[cid].shortName}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="planned-card">
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Маршрут ступени (будет добавлена в следующих обновлениях):
                </div>
                {level.plannedLessons?.map((planned) => (
                  <div key={planned.number} className="planned-lesson-row">
                    <span className="planned-lesson-num">{planned.number}</span>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text)' }}>{planned.title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {planned.subtitle}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
