import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';
import { CENTERS } from '../data/centers';
import { LessonProgress } from '../types';

interface GlossaryViewProps {
  progress: Record<string, LessonProgress>;
}

export const GlossaryView: React.FC<GlossaryViewProps> = ({ progress }) => {
  const [query, setQuery] = useState('');
  const [onlyStudied, setOnlyStudied] = useState(false);

  const studiedLessonIds = useMemo(
    () =>
      new Set(
        Object.values(progress)
          .filter((p) => p.theoryCompleted || p.completedAt)
          .map((p) => p.lessonId)
      ),
    [progress]
  );

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((term) => {
      if (onlyStudied) {
        if (!term.introducedInLessonId || !studiedLessonIds.has(term.introducedInLessonId)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        term.term.toLowerCase().includes(q) ||
        (term.classicName?.toLowerCase().includes(q) ?? false) ||
        term.shortDefinition.toLowerCase().includes(q) ||
        term.modernExample.toLowerCase().includes(q)
      );
    });
  }, [query, onlyStudied, studiedLessonIds]);

  return (
    <div className="stack-md" style={{ gap: 18 }}>
      <div>
        <p className="section-kicker">Словарь метода</p>
        <h1 className="serif-heading" style={{ fontSize: 28 }}>
          Классические понятия
        </h1>
        <p className="muted-text" style={{ fontSize: 14, marginTop: 4 }}>
          Язык Четвёртого пути в переводе на современные жизненные ситуации. Можно изучать заранее
          или возвращаться после уроков.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="stack-sm">
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 13,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="search"
            className="text-input"
            style={{ paddingLeft: 38 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти понятие (например, буферы, экипаж, стоп)..."
          />
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className={`chip chip-selectable ${!onlyStudied ? 'chip-accent' : ''}`}
            onClick={() => setOnlyStudied(false)}
          >
            Все понятия ({GLOSSARY_TERMS.length})
          </button>
          <button
            type="button"
            className={`chip chip-selectable ${onlyStudied ? 'chip-accent' : ''}`}
            onClick={() => setOnlyStudied(true)}
          >
            Изученные в уроках
          </button>
        </div>
      </div>

      {/* Terms List */}
      {filteredTerms.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '28px 18px' }}>
          <p className="muted-text">
            {onlyStudied
              ? 'Пока нет изученных терминов — пройдите теорию первого урока, и понятия появятся здесь.'
              : 'Ничего не найдено по этому запросу.'}
          </p>
        </div>
      ) : (
        <div className="stack-md">
          {filteredTerms.map((item) => {
            const isStudied = Boolean(
              item.introducedInLessonId && studiedLessonIds.has(item.introducedInLessonId)
            );
            const center = item.relatedCenter ? CENTERS[item.relatedCenter] : undefined;

            return (
              <article key={item.id} className="card stack-sm">
                <div className="row-between" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <h2 className="serif-heading" style={{ fontSize: 22 }}>
                      {item.term}
                    </h2>
                    {item.classicName && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        В первоисточниках: {item.classicName}
                      </div>
                    )}
                  </div>

                  {isStudied ? (
                    <span className="chip chip-success" style={{ flexShrink: 0 }}>
                      <Check size={12} />
                      Урок {item.introducedInLessonId}
                    </span>
                  ) : item.introducedInLessonId ? (
                    <span className="chip" style={{ flexShrink: 0 }}>
                      Урок {item.introducedInLessonId}
                    </span>
                  ) : (
                    <span className="chip" style={{ flexShrink: 0 }}>
                      Дальше в курсе
                    </span>
                  )}
                </div>

                <p style={{ margin: '4px 0 0', fontSize: 14.5, lineHeight: 1.55 }}>
                  {item.shortDefinition}
                </p>

                <div className="card-subtle" style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text)' }}>В жизни: </strong>
                  {item.modernExample}
                </div>

                {center && (
                  <div style={{ marginTop: 2 }}>
                    <span
                      className="center-pill"
                      style={{
                        padding: '2px 9px',
                        fontSize: 11.5,
                        backgroundColor: center.bgTint,
                        borderColor: 'transparent',
                      }}
                    >
                      <span className="center-dot" style={{ backgroundColor: center.color }} />
                      {center.name}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
