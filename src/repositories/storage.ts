import { SCHEMA_VERSION, STORAGE_KEY } from '../config/brand';
import { buildSeedDatabase } from '../data/seeds';
import type { NexoDatabase } from '../types';

export interface DatabaseRepository {
  load(): NexoDatabase;
  save(db: NexoDatabase): void;
  reset(): NexoDatabase;
  exportJson(db: NexoDatabase): string;
  importJson(raw: string): NexoDatabase;
}

function migrateDatabase(raw: Partial<NexoDatabase>): NexoDatabase {
  const fresh = buildSeedDatabase();
  // Safe shallow merge for forward migrations when schemaVersion evolves
  return {
    ...fresh,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
  } as NexoDatabase;
}

export class LocalDemoRepository implements DatabaseRepository {
  load(): NexoDatabase {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = buildSeedDatabase();
        this.save(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<NexoDatabase>;
      if (!parsed || typeof parsed !== 'object' || !parsed.products || parsed.products.length === 0) {
        const seeded = buildSeedDatabase();
        this.save(seeded);
        return seeded;
      }
      if ((parsed.schemaVersion || 0) < SCHEMA_VERSION) {
        const migrated = migrateDatabase(parsed);
        this.save(migrated);
        return migrated;
      }
      return parsed as NexoDatabase;
    } catch {
      const seeded = buildSeedDatabase();
      this.save(seeded);
      return seeded;
    }
  }

  save(db: NexoDatabase): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota fallback — keep in-memory state working
    }
  }

  reset(): NexoDatabase {
    const seeded = buildSeedDatabase();
    this.save(seeded);
    return seeded;
  }

  exportJson(db: NexoDatabase): string {
    return JSON.stringify(db, null, 2);
  }

  importJson(raw: string): NexoDatabase {
    const parsed = JSON.parse(raw) as Partial<NexoDatabase>;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.categories)) {
      throw new Error('File JSON không đúng định dạng cơ sở dữ liệu NEXO ONE.');
    }
    const migrated = migrateDatabase(parsed);
    this.save(migrated);
    return migrated;
  }
}

export const demoRepository = new LocalDemoRepository();
