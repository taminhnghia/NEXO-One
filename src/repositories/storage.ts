import { BACKUP_KEY, BACKUP_KEY_V12, SCHEMA_VERSION, STORAGE_KEY } from '../config/brand';
import { buildSeedDatabase } from '../data/seeds';
import { buildV11Extension } from '../data/seeds/v11Seed';
import { buildV12Extension } from '../data/seeds/v12Seed';
import type { NexoDatabase } from '../types';

export interface DatabaseRepository {
  load(): NexoDatabase;
  save(db: NexoDatabase): void;
  reset(): NexoDatabase;
  exportJson(db: NexoDatabase): string;
  importJson(raw: string): NexoDatabase;
}

function migrateDatabase(raw: Partial<NexoDatabase>, backupCreated = false): NexoDatabase {
  const fresh = buildSeedDatabase();
  const prevVersion = raw.schemaVersion || 1;
  const organizations = Array.isArray(raw.organizations) && raw.organizations.length ? raw.organizations : fresh.organizations;
  const partners = Array.isArray(raw.partners) && raw.partners.length ? raw.partners : fresh.partners;
  const orders = Array.isArray(raw.orders) ? raw.orders : fresh.orders;
  const projects = Array.isArray(raw.projects) ? raw.projects : fresh.projects;
  const subscriptions = Array.isArray(raw.subscriptions) ? raw.subscriptions : fresh.subscriptions;
  const products = Array.isArray(raw.products) && raw.products.length ? raw.products : fresh.products;

  const v11 = raw.v11
    ? {
        ...buildV11Extension({
          partners,
          orders,
          projects,
          subscriptions,
          productIds: products.map((p) => p.id),
        }),
        ...raw.v11,
      }
    : buildV11Extension({
        partners,
        orders,
        projects,
        subscriptions,
        productIds: products.map((p) => p.id),
      });

  const baseV12 = buildV12Extension({
    partnerProfiles: v11.partnerProfiles,
    organizations,
    subscriptions,
    products,
  });
  const v12 = raw.v12 ? { ...baseV12, ...raw.v12 } : baseV12;

  if (prevVersion < SCHEMA_VERSION) {
    v11.migrationLog = [
      ...(v11.migrationLog || []),
      {
        fromVersion: prevVersion,
        toVersion: SCHEMA_VERSION,
        migratedAt: new Date().toISOString(),
        backupKey: backupCreated ? (prevVersion >= 2 ? BACKUP_KEY_V12 : BACKUP_KEY) : undefined,
      },
    ];
  }

  const seededEco = fresh.ecosystemProducts;
  const existingEcoMap = new Map((raw.ecosystemProducts || []).map((e) => [e.id, e]));
  const ecosystemProducts = seededEco.map((seedItem) => {
    const cur = existingEcoMap.get(seedItem.id);
    if (!cur) return seedItem;
    if (
      cur.productStatus !== seedItem.productStatus ||
      cur.websiteUrl !== seedItem.websiteUrl ||
      cur.name !== seedItem.name ||
      cur.category !== seedItem.category
    ) {
      return {
        ...cur,
        name: seedItem.name,
        category: seedItem.category,
        targetAudience: seedItem.targetAudience,
        description: seedItem.description,
        features: seedItem.features,
        websiteUrl: seedItem.websiteUrl,
        demoUrl: seedItem.demoUrl,
        registrationUrl: seedItem.registrationUrl,
        productStatus: seedItem.productStatus,
        integrationStatus: seedItem.integrationStatus,
        pricingSummary: seedItem.pricingSummary,
        supportInfo: seedItem.supportInfo,
        isDemo: seedItem.isDemo,
      };
    }
    return cur;
  });

  return {
    ...fresh,
    ...raw,
    ecosystemProducts,
    partners: partners.map((p) => ({
      ...p,
      reservedBalance: p.reservedBalance ?? 0,
      reversedBalance: p.reversedBalance ?? 0,
    })),
    v11,
    v12,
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
      if ((parsed.schemaVersion || 0) < SCHEMA_VERSION || !parsed.v11 || !parsed.v12) {
        let backedUp = false;
        try {
          localStorage.setItem((parsed.schemaVersion || 0) >= 2 ? BACKUP_KEY_V12 : BACKUP_KEY, raw);
          backedUp = true;
        } catch {
          // ignore quota error
        }
        const migrated = migrateDatabase(parsed, backedUp);
        this.save(migrated);
        return migrated;
      }
      const existing = parsed as NexoDatabase;
      if (existing.v11 && !Array.isArray(existing.v11.quickRegistrations)) {
        existing.v11.quickRegistrations = [];
      }
      // Keep ecosystem products synced with live production URLs, new ECO-10 HocHanh, and ECO-09 iMix Browser
      const seededEco = buildSeedDatabase().ecosystemProducts;
      const existingEcoMap = new Map((existing.ecosystemProducts || []).map((e) => [e.id, e]));
      let ecoChanged = !Array.isArray(existing.ecosystemProducts) || existing.ecosystemProducts.length !== seededEco.length;
      const mergedEco = seededEco.map((seedItem) => {
        const cur = existingEcoMap.get(seedItem.id);
        if (!cur) {
          ecoChanged = true;
          return seedItem;
        }
        if (
          cur.productStatus !== seedItem.productStatus ||
          cur.websiteUrl !== seedItem.websiteUrl ||
          cur.name !== seedItem.name ||
          cur.category !== seedItem.category
        ) {
          ecoChanged = true;
          return {
            ...cur,
            name: seedItem.name,
            category: seedItem.category,
            targetAudience: seedItem.targetAudience,
            description: seedItem.description,
            features: seedItem.features,
            websiteUrl: seedItem.websiteUrl,
            demoUrl: seedItem.demoUrl,
            registrationUrl: seedItem.registrationUrl,
            productStatus: seedItem.productStatus,
            integrationStatus: seedItem.integrationStatus,
            pricingSummary: seedItem.pricingSummary,
            supportInfo: seedItem.supportInfo,
            isDemo: seedItem.isDemo,
          };
        }
        return cur;
      });
      if (ecoChanged) {
        existing.ecosystemProducts = mergedEco;
        this.save(existing);
      }
      return existing;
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
