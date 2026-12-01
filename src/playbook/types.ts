/** Modelo de dados de um playbook de treino. Conteúdo fica em plans/, a renderização em app.ts. */

export interface Exercise {
  readonly name: string;
  /** Dica de execução em linguagem simples. */
  readonly cue: string;
  /** Opção para quem sente a articulação ou não tem o aparelho. */
  readonly alternative?: string;
  /** Prescrição fixa (ex.: "30–40 s"); quando ausente, usa séries × repetições da semana. */
  readonly fixed?: string;
  /** Prescrição que muda a cada semana do ciclo (uma entrada por semana). Tem prioridade sobre `fixed`. */
  readonly byWeek?: readonly string[];
}

export interface ExerciseBlock {
  readonly title: string;
  readonly exercises: readonly Exercise[];
}

interface BaseDay {
  readonly id: DayId;
  readonly label: string;
  readonly focus: string;
}

export interface TrainingDay extends BaseDay {
  readonly kind: 'treino';
  readonly muscles: readonly string[];
  readonly warmup: readonly string[];
  readonly blocks: readonly ExerciseBlock[];
}

export interface RecoveryDay extends BaseDay {
  readonly kind: 'recuperacao' | 'descanso';
  readonly tasks: readonly string[];
}

export type Day = TrainingDay | RecoveryDay;

export type DayId = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';

export interface WeekPhase {
  readonly number: number;
  readonly name: string;
  readonly sets: number;
  readonly reps: string;
  readonly rest: string;
  readonly effort: string;
  readonly note: string;
}

export interface GlossaryEntry {
  readonly term: string;
  readonly meaning: string;
}

export interface Plan {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly tagline: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly weeks: readonly WeekPhase[];
  readonly days: readonly Day[];
  readonly glossary: readonly GlossaryEntry[];
  readonly safety: readonly string[];
}
