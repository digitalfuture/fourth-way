import { CenterId, CenterInfo } from '../types';

export const CENTERS: Record<CenterId, CenterInfo> = {
  intellectual: {
    id: 'intellectual',
    name: 'Интеллектуальный центр',
    shortName: 'Интеллект',
    description: 'Мысли, планирование, сравнения, анализ, внутренние диалоги и слова.',
    signals: 'Бесконечная прокрутка мыслей, споры в голове, попытки «объяснить» чувства.',
    color: 'var(--center-intellectual)',
    bgTint: 'var(--center-intellectual-bg)',
  },
  emotional: {
    id: 'emotional',
    name: 'Эмоциональный центр',
    shortName: 'Эмоции',
    description: 'Чувства, симпатии, антипатии, вдохновение, тревога, обида, раздражение.',
    signals: 'Резкий спазм в груди, вспышка раздражения, внезапное воодушевление или уныние.',
    color: 'var(--center-emotional)',
    bgTint: 'var(--center-emotional-bg)',
  },
  moving: {
    id: 'moving',
    name: 'Двигательный центр',
    shortName: 'Движение',
    description: 'Выученные действия, позы, мимика, походка, речь, привычные жесты.',
    signals: 'Автоматическая проверка телефона, сутулость, сжатая челюсть, торопливые жесты.',
    color: 'var(--center-moving)',
    bgTint: 'var(--center-moving-bg)',
  },
  instinctive: {
    id: 'instinctive',
    name: 'Инстинктивный центр',
    shortName: 'Инстинкт',
    description: 'Внутренняя работа организма: дыхание, вкус, боль, усталость, тепло, голод.',
    signals: 'Поверхностное дыхание, напряжение в животе, сонливость, физический комфорт или дискомфорт.',
    color: 'var(--center-instinctive)',
    bgTint: 'var(--center-instinctive-bg)',
  },
  presence: {
    id: 'presence',
    name: 'Присутствие',
    shortName: 'Присутствие',
    description: 'Момент ясности: вы одновременно воспринимаете мир и помните о себе.',
    signals: 'Спокойное расширенное внимание, ощущение тела целиком, отсутствие спешки.',
    color: 'var(--center-presence)',
    bgTint: 'var(--center-presence-bg)',
  },
};

export const CENTER_LIST: CenterInfo[] = [
  CENTERS.intellectual,
  CENTERS.emotional,
  CENTERS.moving,
  CENTERS.instinctive,
  CENTERS.presence,
];

export const FOUR_BASIC_CENTERS: CenterInfo[] = [
  CENTERS.intellectual,
  CENTERS.emotional,
  CENTERS.moving,
  CENTERS.instinctive,
];
