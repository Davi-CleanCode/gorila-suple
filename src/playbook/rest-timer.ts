/** Cronômetro de descanso fixo no rodapé: escolhe 60/90/120 s e avisa quando acabar. */
import { h, icon, ICONS } from './dom';

const PRESETS_SECONDS = [60, 90, 120] as const;
const TICK_MS = 250;
const FINISH_VIBRATION_MS = [200, 100, 200];

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export class RestTimer {
  readonly element: HTMLElement;
  private readonly display: HTMLElement;
  private readonly stopButton: HTMLButtonElement;
  private endsAt = 0;
  private intervalId: number | null = null;

  constructor() {
    this.display = h('span', { className: 'timer-display', attrs: { 'aria-live': 'polite' } }, 'Descanso');
    this.stopButton = h(
      'button',
      { className: 'timer-stop', attrs: { type: 'button', 'aria-label': 'Parar cronômetro', hidden: '' }, on: { click: () => this.stop() } },
      icon(ICONS.close, 16),
    );

    const presets = PRESETS_SECONDS.map((seconds) =>
      h(
        'button',
        { className: 'timer-preset', attrs: { type: 'button' }, on: { click: () => this.start(seconds) } },
        `${seconds}s`,
      ),
    );

    this.element = h(
      'aside',
      { className: 'timer', attrs: { 'aria-label': 'Cronômetro de descanso' } },
      h('span', { className: 'timer-icon' }, icon(ICONS.timer, 18)),
      this.display,
      h('div', { className: 'timer-presets' }, ...presets, this.stopButton),
    );
  }

  start(seconds: number): void {
    this.endsAt = Date.now() + seconds * 1000;
    this.element.classList.add('is-running');
    this.element.classList.remove('is-finished');
    this.stopButton.hidden = false;
    this.clearInterval();
    this.tick();
    this.intervalId = window.setInterval(() => this.tick(), TICK_MS);
  }

  stop(): void {
    this.clearInterval();
    this.element.classList.remove('is-running', 'is-finished');
    this.stopButton.hidden = true;
    this.display.textContent = 'Descanso';
  }

  private tick(): void {
    const remaining = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
    this.display.textContent = formatClock(remaining);
    if (remaining > 0) return;

    this.clearInterval();
    this.element.classList.replace('is-running', 'is-finished');
    this.display.textContent = 'Bora, próxima série!';
    navigator.vibrate?.(FINISH_VIBRATION_MS);
  }

  private clearInterval(): void {
    if (this.intervalId !== null) window.clearInterval(this.intervalId);
    this.intervalId = null;
  }
}
