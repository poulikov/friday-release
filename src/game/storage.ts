export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage quota / private mode errors
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
  highScore(): number {
    const v = Number(storage.get('fridayRelease.highScore') ?? 0);
    return Number.isFinite(v) ? v : 0;
  },
  setHighScore(v: number): void {
    storage.set('fridayRelease.highScore', String(Math.floor(v)));
  },
};
