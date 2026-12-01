/** Progresso do aluno salvo no próprio aparelho (localStorage), validado ao ler. */
import type { DayId } from './types';

interface ProgressData {
  week: number;
  /** Itens marcados: séries, aquecimento e tarefas. Chave = "s{semana}:{dia}:{item}". */
  checked: Record<string, true>;
  /** Dias concluídos. Chave = "s{semana}:{dia}". */
  done: Record<string, true>;
}

const EMPTY: ProgressData = { week: 1, checked: {}, done: {} };

function isFlagMap(value: unknown): value is Record<string, true> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((flag) => flag === true)
  );
}

function isProgressData(value: unknown): value is ProgressData {
  if (typeof value !== 'object' || value === null) return false;
  const data = value as Record<string, unknown>;
  return Number.isInteger(data.week) && isFlagMap(data.checked) && isFlagMap(data.done);
}

export class Progress {
  private data: ProgressData;

  constructor(
    private readonly storageKey: string,
    private readonly weekCount: number,
  ) {
    this.data = this.load();
  }

  get week(): number {
    return this.data.week;
  }

  set week(week: number) {
    this.data.week = Math.min(this.weekCount, Math.max(1, week));
    this.save();
  }

  isChecked(week: number, day: DayId, item: string): boolean {
    return this.data.checked[itemKey(week, day, item)] === true;
  }

  toggle(week: number, day: DayId, item: string): boolean {
    const key = itemKey(week, day, item);
    const checked = !this.data.checked[key];
    if (checked) this.data.checked[key] = true;
    else delete this.data.checked[key];
    this.save();
    return checked;
  }

  isDone(week: number, day: DayId): boolean {
    return this.data.done[dayKey(week, day)] === true;
  }

  setDone(week: number, day: DayId, done: boolean): void {
    const key = dayKey(week, day);
    if (done) this.data.done[key] = true;
    else delete this.data.done[key];
    this.save();
  }

  resetWeek(week: number): void {
    const prefix = `s${week}:`;
    for (const map of [this.data.checked, this.data.done]) {
      for (const key of Object.keys(map)) if (key.startsWith(prefix)) delete map[key];
    }
    this.save();
  }

  private load(): ProgressData {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? 'null');
      if (isProgressData(parsed)) {
        return { ...parsed, week: Math.min(this.weekCount, Math.max(1, parsed.week)) };
      }
    } catch {
      // Dado corrompido ou storage indisponível: começa do zero.
    }
    return structuredCloneSafe(EMPTY);
  }

  private save(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch {
      // Navegação privada: o progresso vale só para esta visita.
    }
  }
}

function itemKey(week: number, day: DayId, item: string): string {
  return `${dayKey(week, day)}:${item}`;
}

function dayKey(week: number, day: DayId): string {
  return `s${week}:${day}`;
}

function structuredCloneSafe(data: ProgressData): ProgressData {
  return { week: data.week, checked: { ...data.checked }, done: { ...data.done } };
}
