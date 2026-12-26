export type GameState = 'title' | 'playing' | 'paused' | 'upgrade' | 'gameover' | 'victory';

export class GameStateMachine {
  current: GameState = 'title';
  private listeners = new Set<(s: GameState, prev: GameState) => void>();

  set(next: GameState): void {
    if (next === this.current) return;
    const prev = this.current;
    this.current = next;
    for (const fn of this.listeners) fn(next, prev);
  }

  onChange(fn: (s: GameState, prev: GameState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get isPlaying(): boolean {
    return this.current === 'playing';
  }
}
