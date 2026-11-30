import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Play, RotateCcw, Sparkles } from 'lucide-react';
import { CENTER_LIST } from '../data/centers';
import { CenterId, ReminderSettings, StopDetails } from '../types';
import { getNextReminderText } from '../services/storage';

interface StopTrainerProps {
  reminders: ReminderSettings;
  onUpdateReminders: (patch: Partial<ReminderSettings>) => void;
  onTestReminder: () => void;
  onSaveStopEntry: (params: {
    centers: CenterId[];
    stateTag: string;
    note: string;
    stopDetails: StopDetails;
  }) => void;
}

const TOTAL_SECONDS = 30;

const BODY_TAGS = ['Сжаты плечи / челюсть', 'Сутулость / спешка', 'Тело расслаблено', 'Усталость'];
const EMOTION_TAGS = ['Спокойствие', 'Фоновая спешка', 'Раздражение', 'Тревога', 'Скука'];
const THOUGHT_TAGS = ['Рабочие задачи', 'Внутренний спор', 'Залипание в экран', 'Тишина'];

const INTERVAL_OPTIONS = [15, 30, 45, 60, 90];

function getPhaseInfo(secondsLeft: number): { label: string; prompt: string } {
  const elapsed = TOTAL_SECONDS - secondsLeft;
  if (elapsed < 6) {
    return {
      label: '1 · Замри',
      prompt: 'Не поправляй спину и не меняй выражение лица. Просто заметь позу, в которой был(а) секунду назад.',
    };
  }
  if (elapsed < 15) {
    return {
      label: '2 · Тело',
      prompt: 'Пробеги вниманием по лбу, челюсти, плечам и животу. Есть ли лишнее напряжение? Мягко отпусти его.',
    };
  }
  if (elapsed < 23) {
    return {
      label: '3 · Эмоция и мысль',
      prompt: 'Какой эмоциональный фон прямо сейчас? Какая мысль оборвалась на полуслове?',
    };
  }
  return {
    label: '4 · Присутствие',
    prompt: 'Один спокойный выдох. Почувствуй опору ног и вес тела целиком: «Я здесь и сейчас».',
  };
}

export const StopTrainer: React.FC<StopTrainerProps> = ({
  reminders,
  onUpdateReminders,
  onTestReminder,
  onSaveStopEntry,
}) => {
  const [stage, setStage] = useState<'idle' | 'running' | 'log' | 'saved'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);

  // Snapshot logger state
  const [bodyTag, setBodyTag] = useState(BODY_TAGS[0]);
  const [emotionTag, setEmotionTag] = useState(EMOTION_TAGS[0]);
  const [thoughtTag, setThoughtTag] = useState(THOUGHT_TAGS[0]);
  const [centers, setCenters] = useState<CenterId[]>(['presence']);
  const [note, setNote] = useState('');

  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });

  useEffect(() => {
    if (stage !== 'running') return;
    if (secondsLeft <= 0) {
      setStage('log');
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [stage, secondsLeft]);

  const startStop = () => {
    setSecondsLeft(TOTAL_SECONDS);
    setStage('running');
  };

  const resetStop = () => {
    setSecondsLeft(TOTAL_SECONDS);
    setStage('idle');
    setNote('');
  };

  const toggleCenter = (cid: CenterId) => {
    setCenters((prev) =>
      prev.includes(cid) ? prev.filter((item) => item !== cid) : [...prev, cid]
    );
  };

  const handleSave = () => {
    const activeCenters: CenterId[] = centers.length > 0 ? centers : ['presence'];
    onSaveStopEntry({
      centers: activeCenters,
      stateTag: 'Стоп-снимок',
      note: note.trim(),
      stopDetails: {
        body: bodyTag,
        emotion: emotionTag,
        thought: thoughtTag,
      },
    });
    setStage('saved');
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !reminders.enabled;
    if (nextEnabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifStatus(perm);
      } catch {
        // Игнорируем ошибку, если браузер не позволяет запрос
      }
    }
    onUpdateReminders({ enabled: nextEnabled });
  };

  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = (TOTAL_SECONDS - secondsLeft) / TOTAL_SECONDS;
  const dashOffset = circumference * (1 - progressRatio);
  const phase = getPhaseInfo(secondsLeft);

  return (
    <div className="stack-md" style={{ gap: 20 }}>
      <div>
        <p className="section-kicker">Упражнение «Стоп»</p>
        <h1 className="serif-heading" style={{ fontSize: 28 }}>
          Точка остановки
        </h1>
        <p className="muted-text" style={{ fontSize: 14, marginTop: 4 }}>
          Короткая 30-секундная пауза, которая прерывает автопилот и показывает реальное состояние
          тела, эмоций и мыслей.
        </p>
      </div>

      {/* Interactive Trainer Card */}
      <section className="card">
        {(stage === 'idle' || stage === 'running') && (
          <div className="stop-stage">
            <div className="stop-ring-wrap">
              <div className={`stop-ring-pulse ${stage === 'running' ? 'running' : ''}`} />
              <svg className="stop-ring-svg" width="196" height="196" viewBox="0 0 196 196">
                <circle
                  cx="98"
                  cy="98"
                  r={radius}
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="3"
                />
                <circle
                  cx="98"
                  cy="98"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={stage === 'idle' ? circumference : dashOffset}
                  style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                />
              </svg>
              <div className="stop-center-content">
                <span className="stop-phase-label">
                  {stage === 'idle' ? 'Готовность' : phase.label}
                </span>
                <span className="stop-timer">{secondsLeft}с</span>
              </div>
            </div>

            <p className="stop-prompt-text">
              {stage === 'idle'
                ? 'Нажмите «Стоп» — и на ближайшие 30 секунд замрите там, где вы есть, переводя внимание внутрь.'
                : phase.prompt}
            </p>

            {stage === 'idle' ? (
              <div className="row-wrap" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn btn-primary" onClick={startStop}>
                  <Play size={16} />
                  Начать паузу (30 сек)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStage('log')}
                >
                  Сразу записать снимок
                </button>
              </div>
            ) : (
              <div className="row-wrap" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setStage('log')}
                >
                  Зафиксировать снимок
                </button>
                <button type="button" className="btn btn-ghost" onClick={resetStop}>
                  <RotateCcw size={15} />
                  Сбросить
                </button>
              </div>
            )}
          </div>
        )}

        {stage === 'log' && (
          <div className="stack-md">
            <div className="row-between">
              <span className="section-kicker" style={{ margin: 0 }}>
                Снимок момента (10 секунд)
              </span>
              <button type="button" className="btn btn-ghost" onClick={resetStop}>
                Отмена
              </button>
            </div>

            <div className="stack-sm">
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
                1. Тело в момент остановки
              </div>
              <div className="quick-tags">
                {BODY_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`chip chip-selectable ${bodyTag === tag ? 'chip-accent' : ''}`}
                    onClick={() => setBodyTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack-sm">
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
                2. Эмоциональный фон
              </div>
              <div className="quick-tags">
                {EMOTION_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`chip chip-selectable ${emotionTag === tag ? 'chip-accent' : ''}`}
                    onClick={() => setEmotionTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack-sm">
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
                3. Где были мысли
              </div>
              <div className="quick-tags">
                {THOUGHT_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`chip chip-selectable ${thoughtTag === tag ? 'chip-accent' : ''}`}
                    onClick={() => setThoughtTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack-sm">
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
                4. Какой центр был главным?
              </div>
              <div className="row-wrap">
                {CENTER_LIST.map((center) => {
                  const active = centers.includes(center.id);
                  return (
                    <button
                      key={center.id}
                      type="button"
                      className="center-pill chip-selectable"
                      style={
                        active
                          ? {
                              backgroundColor: center.bgTint,
                              borderColor: center.color,
                              color: 'var(--text)',
                            }
                          : undefined
                      }
                      onClick={() => toggleCenter(center.id)}
                    >
                      <span className="center-dot" style={{ backgroundColor: center.color }} />
                      {center.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="stack-sm">
              <label
                htmlFor="stop-note"
                style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}
              >
                Короткая заметка (по желанию)
              </label>
              <input
                id="stop-note"
                type="text"
                className="text-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например: поймал себя с поднятыми плечами за чтением чата"
              />
            </div>

            <button type="button" className="btn btn-primary btn-full" onClick={handleSave}>
              <CheckCircle2 size={16} />
              Сохранить в дневник
            </button>
          </div>
        )}

        {stage === 'saved' && (
          <div className="stack-md" style={{ textAlign: 'center', padding: '18px 8px' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: 'var(--success-bg)',
                color: 'var(--success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
              }}
            >
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="serif-heading" style={{ fontSize: 24 }}>
                Снимок сохранён
              </h2>
              <p className="muted-text" style={{ fontSize: 14, marginTop: 4 }}>
                Вы вернули себе 30 секунд живого присутствия. Теперь можно спокойно вернуться к делам.
              </p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={resetStop}>
              Сделать ещё одну паузу
            </button>
          </div>
        )}
      </section>

      {/* Random Shock Reminders */}
      <section className="card stack-md">
        <div className="row-between">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--accent-bg)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bell size={18} />
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>Будильник присутствия</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {getNextReminderText(reminders)}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminders.enabled}
            data-checked={reminders.enabled}
            className="toggle-switch"
            onClick={handleToggleReminders}
          >
            <span className="toggle-thumb" />
          </button>
        </div>

        <p className="muted-text" style={{ fontSize: 13.5 }}>
          Пока вкладка открыта, приложение будет подавать неожиданный мягкий сигнал со случайным
          разбросом (±25%), чтобы внимание не привыкало к расписанию. Позже эту функцию идеально
          подхватит Telegram-бот.
        </p>

        <div className="stack-sm">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Примерная частота:</div>
          <div className="row-wrap">
            {INTERVAL_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                className={`chip chip-selectable ${
                  reminders.intervalMinutes === mins ? 'chip-accent' : ''
                }`}
                onClick={() => onUpdateReminders({ intervalMinutes: mins })}
              >
                ~{mins} мин
              </button>
            ))}
          </div>
        </div>

        {notifStatus === 'denied' && (
          <div style={{ fontSize: 12.5, color: 'var(--warning)' }}>
            Браузерные уведомления заблокированы — сигнал будет показан мягким баннером внутри
            вкладки.
          </div>
        )}

        <button type="button" className="btn btn-secondary" onClick={onTestReminder}>
          <Bell size={15} />
          Проверить сигнал прямо сейчас
        </button>
      </section>
    </div>
  );
};
