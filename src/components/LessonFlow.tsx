import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Compass,
  Eye,
  Lightbulb,
  PauseCircle,
  Sparkles,
} from 'lucide-react';
import { CENTER_LIST } from '../data/centers';
import { GLOSSARY_TERMS } from '../data/glossary';
import { ALL_LESSONS } from '../data/levels';
import { CenterId, JournalEntry, Lesson, LessonProgress } from '../types';

type LessonStep = 'theory' | 'cases' | 'practice' | 'reflection' | 'done';

interface LessonFlowProps {
  lesson: Lesson;
  progress?: LessonProgress;
  onBackToPath: () => void;
  onMarkStep: (lessonId: string, patch: Partial<LessonProgress>) => void;
  onCompleteLesson: (params: {
    lesson: Lesson;
    centers: CenterId[];
    stateTag: string;
    honestyOptionLabel: string;
    note: string;
  }) => JournalEntry;
  onOpenStopTrainer: () => void;
  onOpenNextLesson: (nextLesson: Lesson) => void;
}

const STEP_ORDER: { id: Exclude<LessonStep, 'done'>; label: string }[] = [
  { id: 'theory', label: '1. Теория' },
  { id: 'cases', label: '2. Кейсы' },
  { id: 'practice', label: '3. Практика' },
  { id: 'reflection', label: '4. Проверка' },
];

export const LessonFlow: React.FC<LessonFlowProps> = ({
  lesson,
  progress,
  onBackToPath,
  onMarkStep,
  onCompleteLesson,
  onOpenStopTrainer,
  onOpenNextLesson,
}) => {
  const [step, setStep] = useState<LessonStep>('theory');
  const [theoryIdx, setTheoryIdx] = useState(0);
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);

  // Cases state
  const [caseIdx, setCaseIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [solvedCases, setSolvedCases] = useState<Record<string, boolean>>({});

  // Reflection state
  const [selectedHonestyId, setSelectedHonestyId] = useState<string | null>(null);
  const [selectedCenters, setSelectedCenters] = useState<CenterId[]>(
    lesson.targetCenters.slice(0, 1)
  );
  const [note, setNote] = useState('');
  const [savedEntry, setSavedEntry] = useState<JournalEntry | null>(null);

  const currentTheoryCard = lesson.theory[theoryIdx];
  const currentCase = lesson.cases[caseIdx];

  const unlockedGlossaryObjects = useMemo(
    () => GLOSSARY_TERMS.filter((t) => lesson.unlockedTerms.includes(t.id)),
    [lesson.unlockedTerms]
  );

  const nextLesson = useMemo(() => {
    const idx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
    if (idx === -1 || idx >= ALL_LESSONS.length - 1) return null;
    return ALL_LESSONS[idx + 1];
  }, [lesson.id]);

  const handleTheoryNext = () => {
    setExpandedTermId(null);
    if (theoryIdx < lesson.theory.length - 1) {
      setTheoryIdx((prev) => prev + 1);
    } else {
      onMarkStep(lesson.id, { theoryCompleted: true });
      setStep('cases');
    }
  };

  const handleChooseOption = (caseId: string, optionId: string, isCorrect: boolean) => {
    setSelectedOptions((prev) => ({ ...prev, [caseId]: optionId }));
    if (isCorrect) {
      setSolvedCases((prev) => ({ ...prev, [caseId]: true }));
    }
  };

  const handleCaseNext = () => {
    if (caseIdx < lesson.cases.length - 1) {
      setCaseIdx((prev) => prev + 1);
    } else {
      onMarkStep(lesson.id, { casesCompleted: true });
      setStep('practice');
    }
  };

  const toggleCenter = (cid: CenterId) => {
    setSelectedCenters((prev) =>
      prev.includes(cid) ? prev.filter((item) => item !== cid) : [...prev, cid]
    );
  };

  const selectedHonesty = lesson.reflection.honestOptions.find(
    (opt) => opt.id === selectedHonestyId
  );

  const handleSubmitReflection = () => {
    if (!selectedHonesty) return;
    const centersToSave: CenterId[] =
      selectedCenters.length > 0 ? selectedCenters : lesson.targetCenters.slice(0, 1);

    const entry = onCompleteLesson({
      lesson,
      centers: centersToSave,
      stateTag: selectedHonesty.stateTag,
      honestyOptionLabel: selectedHonesty.label,
      note: note.trim(),
    });

    setSavedEntry(entry);
    setStep('done');
  };

  const activeTermObj = currentTheoryCard?.keyTermId
    ? GLOSSARY_TERMS.find((t) => t.id === currentTheoryCard.keyTermId)
    : undefined;

  return (
    <div className="lesson-flow">
      {/* Top Bar */}
      <div className="lesson-topbar">
        <button type="button" className="btn btn-ghost" onClick={onBackToPath}>
          <ArrowLeft size={16} />К карте пути
        </button>
        <span className="chip chip-accent">Урок {lesson.number}</span>
      </div>

      <div>
        <h1 className="serif-heading" style={{ fontSize: 27 }}>
          {lesson.title}
        </h1>
        <p className="muted-text" style={{ fontSize: 13.5, marginTop: 4 }}>
          {lesson.subtitle}
        </p>
      </div>

      {/* Stepper */}
      {step !== 'done' && (
        <div className="stepper" role="tablist" aria-label="Этапы урока">
          {STEP_ORDER.map((item) => {
            const isActive = step === item.id;
            const isDone =
              (item.id === 'theory' && Boolean(progress?.theoryCompleted)) ||
              (item.id === 'cases' && Boolean(progress?.casesCompleted)) ||
              (item.id === 'practice' && Boolean(progress?.practiceStartedAt)) ||
              (item.id === 'reflection' && Boolean(progress?.completedAt));

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`step-tab ${isActive ? 'active' : ''} ${isDone && !isActive ? 'done' : ''}`}
                onClick={() => setStep(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* STEP 1: THEORY */}
      {step === 'theory' && currentTheoryCard && (
        <div className="card theory-card">
          <div className="row-between">
            <span className="section-kicker" style={{ margin: 0 }}>
              Карточка {theoryIdx + 1} из {lesson.theory.length}
            </span>
            {activeTermObj && (
              <button
                type="button"
                className="chip chip-accent chip-selectable"
                onClick={() =>
                  setExpandedTermId((prev) =>
                    prev === activeTermObj.id ? null : activeTermObj.id
                  )
                }
              >
                <BookMarked size={12} />
                {activeTermObj.term}
              </button>
            )}
          </div>

          {activeTermObj && expandedTermId === activeTermObj.id && (
            <div className="card-subtle stack-sm">
              <div style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 600 }}>
                Понятие системы · {activeTermObj.term}
                {activeTermObj.classicName ? ` (${activeTermObj.classicName})` : ''}
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {activeTermObj.shortDefinition}
              </div>
            </div>
          )}

          <h2 className="serif-heading" style={{ fontSize: 23 }}>
            {currentTheoryCard.title}
          </h2>

          {currentTheoryCard.body.map((paragraph, i) => (
            <p key={i} className="theory-paragraph">
              {paragraph}
            </p>
          ))}

          {currentTheoryCard.metaphor && (
            <div className="metaphor-box">
              <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 4 }}>
                Образ для запоминания
              </strong>
              {currentTheoryCard.metaphor}
            </div>
          )}

          {currentTheoryCard.takeaway && (
            <div className="takeaway-box">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Lightbulb size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                {currentTheoryCard.takeaway}
              </span>
            </div>
          )}

          <div className="card-dots" aria-hidden="true">
            {lesson.theory.map((_, idx) => (
              <span key={idx} className={`card-dot ${idx === theoryIdx ? 'active' : ''}`} />
            ))}
          </div>

          <div className="row-between" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={theoryIdx === 0}
              onClick={() => {
                setExpandedTermId(null);
                setTheoryIdx((prev) => Math.max(0, prev - 1));
              }}
            >
              <ArrowLeft size={15} />
              Назад
            </button>

            <button type="button" className="btn btn-primary" onClick={handleTheoryNext}>
              {theoryIdx < lesson.theory.length - 1 ? 'Далее' : 'К разбору кейсов'}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: CASES */}
      {step === 'cases' && currentCase && (
        <div className="card stack-md">
          <div className="row-between">
            <span className="section-kicker" style={{ margin: 0 }}>
              Проверка понимания · Кейс {caseIdx + 1} из {lesson.cases.length}
            </span>
          </div>

          <div className="scenario-box">{currentCase.scenario}</div>

          <h2 className="serif-heading" style={{ fontSize: 21 }}>
            {currentCase.question}
          </h2>

          <div className="option-list">
            {currentCase.options.map((opt) => {
              const isSelected = selectedOptions[currentCase.id] === opt.id;
              let stateClass = '';
              if (isSelected) {
                stateClass = opt.isCorrect ? 'selected-correct' : 'selected-wrong';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`option-btn ${stateClass}`}
                  onClick={() => handleChooseOption(currentCase.id, opt.id, opt.isCorrect)}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>

          {selectedOptions[currentCase.id] && (() => {
            const chosen = currentCase.options.find(
              (o) => o.id === selectedOptions[currentCase.id]
            );
            if (!chosen) return null;
            return (
              <div className={`feedback-box ${chosen.isCorrect ? 'correct' : 'wrong'}`}>
                <strong style={{ display: 'block', marginBottom: 4 }}>
                  {chosen.isCorrect ? 'Точный взгляд' : 'Обратите внимание'}
                </strong>
                {chosen.explanation}
              </div>
            );
          })()}

          <div className="row-between" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (caseIdx > 0) setCaseIdx((prev) => prev - 1);
                else setStep('theory');
              }}
            >
              <ArrowLeft size={15} />
              Назад
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!solvedCases[currentCase.id]}
              onClick={handleCaseNext}
            >
              {caseIdx < lesson.cases.length - 1 ? 'Следующий кейс' : 'К упражнению в жизни'}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PRACTICE */}
      {step === 'practice' && (
        <div className="card stack-md">
          <div className="row-between">
            <span className="section-kicker" style={{ margin: 0 }}>
              Упражнение в реальной жизни
            </span>
            <span className="chip">{lesson.practice.durationHint}</span>
          </div>

          <h2 className="serif-heading" style={{ fontSize: 24 }}>
            {lesson.practice.title}
          </h2>

          <p className="muted-text" style={{ fontSize: 14.5 }}>
            {lesson.practice.summary}
          </p>

          <ol className="practice-steps">
            {lesson.practice.steps.map((text, idx) => (
              <li key={idx} className="practice-step-item">
                <span className="practice-step-num">{idx + 1}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>

          <div className="card-subtle stack-sm">
            <div style={{ fontSize: 13 }}>
              <strong style={{ color: 'var(--accent)' }}>Якорь в дне: </strong>
              <span style={{ color: 'var(--text-secondary)' }}>{lesson.practice.anchorCue}</span>
            </div>
            <div style={{ fontSize: 13 }}>
              <strong style={{ color: 'var(--text)' }}>На что смотреть: </strong>
              <span style={{ color: 'var(--text-secondary)' }}>{lesson.practice.watchFor}</span>
            </div>
          </div>

          {lesson.practice.supportsStopTrainer && (
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => {
                onMarkStep(lesson.id, { practiceStartedAt: new Date().toISOString() });
                onOpenStopTrainer();
              }}
            >
              <PauseCircle size={17} />
              Открыть тренажёр «Стоп» прямо сейчас
            </button>
          )}

          <div className="stack-sm" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => {
                onMarkStep(lesson.id, { practiceStartedAt: new Date().toISOString() });
                setStep('reflection');
              }}
            >
              Перейти к проверке практикой
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => {
                onMarkStep(lesson.id, { practiceStartedAt: new Date().toISOString() });
                onBackToPath();
              }}
            >
              Взять в день и вернуться позже
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: REFLECTION CHECK-IN */}
      {step === 'reflection' && (
        <div className="card stack-md">
          <span className="section-kicker" style={{ margin: 0 }}>
            Проверка практикой · Честный чек-ин
          </span>

          <h2 className="serif-heading" style={{ fontSize: 23 }}>
            {lesson.reflection.question}
          </h2>

          <p className="muted-text" style={{ fontSize: 13.5 }}>
            В Четвёртом пути нет «плохих» ответов: заметить, что вы забывали о практике — такое же
            ценное наблюдение, как и поймать момент ясности.
          </p>

          <div className="option-list">
            {lesson.reflection.honestOptions.map((opt) => {
              const isSelected = selectedHonestyId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`option-btn ${isSelected ? 'selected-accent' : ''}`}
                  onClick={() => setSelectedHonestyId(opt.id)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {selectedHonesty && (
            <div className="feedback-box neutral">
              <strong style={{ display: 'block', marginBottom: 3 }}>Отклик метода</strong>
              {selectedHonesty.feedback}
            </div>
          )}

          <div className="stack-sm">
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
              Какие центры вы заметили в этом опыте?
            </label>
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

          <div className="stack-sm">
            <label
              htmlFor="lesson-reflection-note"
              style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}
            >
              Короткое наблюдение в дневник (1–2 фразы, по желанию)
            </label>
            <textarea
              id="lesson-reflection-note"
              className="textarea-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={lesson.reflection.notePlaceholder}
            />
          </div>

          <div className="row-between">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStep('practice')}
            >
              <ArrowLeft size={15} />
              Назад
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedHonesty}
              onClick={handleSubmitReflection}
            >
              <CheckCircle2 size={16} />
              Завершить урок
            </button>
          </div>
        </div>
      )}

      {/* DONE SCREEN */}
      {step === 'done' && (
        <div className="card stack-md" style={{ textAlign: 'center', padding: '26px 20px' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--success-bg)',
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
            }}
          >
            <Eye size={24} />
          </div>

          <div>
            <p className="section-kicker">Урок {lesson.number} завершён</p>
            <h2 className="serif-heading" style={{ fontSize: 26 }}>
              Наблюдение сохранено в дневник
            </h2>
          </div>

          {savedEntry?.mirrorResponse && (
            <div className="mirror-box" style={{ textAlign: 'left' }}>
              {savedEntry.mirrorResponse}
            </div>
          )}

          {unlockedGlossaryObjects.length > 0 && (
            <div className="card-subtle stack-sm" style={{ textAlign: 'left' }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--accent)',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sparkles size={13} />
                Закреплённые понятия в словаре:
              </div>
              <div className="row-wrap">
                {unlockedGlossaryObjects.map((t) => (
                  <span key={t.id} className="chip chip-accent">
                    {t.term}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="muted-text" style={{ fontSize: 13.5 }}>
            Не торопитесь проглатывать следующий урок сразу — в Четвёртом пути лучше прожить
            одно маленькое наблюдение вживую, чем прочитать десять теорий подряд.
          </p>

          <div className="stack-sm">
            {nextLesson && (
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => onOpenNextLesson(nextLesson)}
              >
                Перейти к уроку {nextLesson.number}: {nextLesson.title}
                <ArrowRight size={15} />
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-full" onClick={onBackToPath}>
              <Compass size={16} />
              Вернуться к карте пути
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
