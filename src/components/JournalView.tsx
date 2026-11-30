import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Trash2, X } from 'lucide-react';
import { CENTERS, CENTER_LIST } from '../data/centers';
import { CenterId, JournalEntry } from '../types';
import { formatRelativeDate } from '../services/storage';

interface JournalViewProps {
  entries: JournalEntry[];
  onAddManualEntry: (params: {
    centers: CenterId[];
    stateTag: string;
    note: string;
  }) => void;
  onDeleteEntry: (id: string) => void;
}

const QUICK_STATE_TAGS = [
  'Поймал автопилот',
  'Заметил отождествление',
  'Сдержал реакцию',
  'Снял телесный зажим',
  'Вспомнил себя',
  'Заметил постфактум',
];

type SourceFilter = 'all' | 'lesson' | 'stop' | 'manual';

export const JournalView: React.FC<JournalViewProps> = ({
  entries,
  onAddManualEntry,
  onDeleteEntry,
}) => {
  const [filter, setFilter] = useState<SourceFilter>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  const [stateTag, setStateTag] = useState(QUICK_STATE_TAGS[0]);
  const [selectedCenters, setSelectedCenters] = useState<CenterId[]>(['intellectual']);
  const [note, setNote] = useState('');

  const filteredEntries = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.source === filter);
  }, [entries, filter]);

  // Center distribution statistics
  const centerStats = useMemo(() => {
    const counts: Record<CenterId, number> = {
      intellectual: 0,
      emotional: 0,
      moving: 0,
      instinctive: 0,
      presence: 0,
    };
    let totalMentions = 0;
    entries.forEach((entry) => {
      entry.centers.forEach((cid) => {
        counts[cid] = (counts[cid] || 0) + 1;
        totalMentions += 1;
      });
    });
    return { counts, totalMentions };
  }, [entries]);

  const toggleCenter = (cid: CenterId) => {
    setSelectedCenters((prev) =>
      prev.includes(cid) ? prev.filter((item) => item !== cid) : [...prev, cid]
    );
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onAddManualEntry({
      centers: selectedCenters.length > 0 ? selectedCenters : ['presence'],
      stateTag,
      note: note.trim(),
    });
    setNote('');
    setComposerOpen(false);
  };

  const getSourceLabel = (entry: JournalEntry): string => {
    if (entry.source === 'stop') return 'Стоп-пауза';
    if (entry.source === 'lesson') return entry.lessonTitle ? `Урок ${entry.lessonId}` : 'Урок';
    return 'Наблюдение';
  };

  return (
    <div className="stack-md" style={{ gap: 20 }}>
      <div className="row-between" style={{ alignItems: 'flex-end' }}>
        <div>
          <p className="section-kicker">Дневник наблюдателя</p>
          <h1 className="serif-heading" style={{ fontSize: 28 }}>
            Зеркало фактов
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setComposerOpen((prev) => !prev)}
        >
          {composerOpen ? <X size={16} /> : <Plus size={16} />}
          {composerOpen ? 'Закрыть' : 'Записать'}
        </button>
      </div>

      {/* Quick Entry Composer */}
      {composerOpen && (
        <form className="card stack-md" onSubmit={handleSaveManual}>
          <span className="section-kicker" style={{ margin: 0 }}>
            Быстрое наблюдение (20 секунд)
          </span>

          <div className="stack-sm">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
              Что именно вы заметили?
            </div>
            <div className="quick-tags">
              {QUICK_STATE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`chip chip-selectable ${stateTag === tag ? 'chip-accent' : ''}`}
                  onClick={() => setStateTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="stack-sm">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
              Активный центр
            </div>
            <div className="row-wrap">
              {CENTER_LIST.map((center) => {
                const active = selectedCenters.includes(center.id);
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

          <textarea
            className="textarea-input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Запишите 1–2 сухих факта без самокритики: что происходило, где было внимание, что чувствовало тело..."
            required
          />

          <button type="submit" className="btn btn-primary btn-full" disabled={!note.trim()}>
            Сохранить наблюдение
          </button>
        </form>
      )}

      {/* Center Map / Balance */}
      {centerStats.totalMentions > 0 && (
        <section className="card stack-md">
          <div className="row-between">
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>Карта центров</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Куда чаще всего уходит ваше внимание по записям дневника
              </div>
            </div>
            <span className="chip">{entries.length} зап.</span>
          </div>

          <div className="center-bars">
            {CENTER_LIST.map((center) => {
              const count = centerStats.counts[center.id];
              const pct =
                centerStats.totalMentions > 0
                  ? Math.round((count / centerStats.totalMentions) * 100)
                  : 0;

              return (
                <div key={center.id} className="center-bar-row">
                  <div className="center-bar-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span className="center-dot" style={{ backgroundColor: center.color }} />
                      {center.shortName}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${pct}%`, backgroundColor: center.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      {entries.length > 0 && (
        <div className="row-wrap">
          {(
            [
              ['all', 'Все'],
              ['lesson', 'Из уроков'],
              ['stop', 'Стоп-паузы'],
              ['manual', 'Заметки'],
            ] as [SourceFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip chip-selectable ${filter === id ? 'chip-accent' : ''}`}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Entries Feed */}
      {filteredEntries.length === 0 ? (
        <div className="card stack-sm" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 4px',
            }}
          >
            <BookOpen size={20} />
          </div>
          <div style={{ fontWeight: 600 }}>Пока нет записей</div>
          <p className="muted-text" style={{ fontSize: 13.5 }}>
            Здесь автоматически сохраняются ваши чек-ины после уроков, «Стоп-снимки» и быстрые
            наблюдения в течение дня.
          </p>
        </div>
      ) : (
        <div className="stack-md">
          {filteredEntries.map((entry) => (
            <article key={entry.id} className="card journal-entry">
              <div className="journal-entry-head">
                <div className="row-wrap" style={{ gap: 6 }}>
                  <span className="chip chip-accent">{entry.stateTag}</span>
                  <span className="chip">{getSourceLabel(entry)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatRelativeDate(entry.createdAt)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: 4 }}
                    aria-label="Удалить запись"
                    title="Удалить запись"
                    onClick={() => onDeleteEntry(entry.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {entry.honestyOptionLabel && (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Чек-ин: {entry.honestyOptionLabel}
                </div>
              )}

              {entry.stopDetails && (
                <div className="card-subtle" style={{ fontSize: 13, display: 'grid', gap: 4 }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Тело: </span>
                    {entry.stopDetails.body}
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Эмоция: </span>
                    {entry.stopDetails.emotion}
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Мысли: </span>
                    {entry.stopDetails.thought}
                  </div>
                </div>
              )}

              {entry.note && (
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55 }}>{entry.note}</p>
              )}

              <div className="row-wrap" style={{ gap: 6 }}>
                {entry.centers.map((cid) => (
                  <span
                    key={cid}
                    className="center-pill"
                    style={{
                      padding: '2px 9px',
                      fontSize: 11.5,
                      backgroundColor: CENTERS[cid].bgTint,
                      borderColor: 'transparent',
                    }}
                  >
                    <span className="center-dot" style={{ backgroundColor: CENTERS[cid].color }} />
                    {CENTERS[cid].shortName}
                  </span>
                ))}
              </div>

              {entry.mirrorResponse && <div className="mirror-box">{entry.mirrorResponse}</div>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
