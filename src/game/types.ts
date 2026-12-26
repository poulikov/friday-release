export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraRig {
  position: Vec3;
  target: Vec3;
  fov: number;
  shake: number;
}

export interface Poolable {
  active: boolean;
}

export class Pool<T extends Poolable> {
  readonly items: T[] = [];
  private factory: () => T;
  private cursor = 0;

  constructor(size: number, factory: () => T) {
    this.factory = factory;
    for (let i = 0; i < size; i++) {
      const item = factory();
      item.active = false;
      this.items.push(item);
    }
  }

  spawn(): T {
    const n = this.items.length;
    for (let i = 0; i < n; i++) {
      const idx = (this.cursor + i) % n;
      const item = this.items[idx];
      if (!item.active) {
        item.active = true;
        this.cursor = (idx + 1) % n;
        return item;
      }
    }
    const fallback = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % n;
    return fallback;
  }

  activeCount(): number {
    let count = 0;
    for (const item of this.items) if (item.active) count++;
    return count;
  }

  clear(onClear?: (item: T) => void): void {
    for (const item of this.items) {
      if (item.active && onClear) onClear(item);
      item.active = false;
    }
  }
}
