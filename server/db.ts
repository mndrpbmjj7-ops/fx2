import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { fxLots, InsertFxLot, InsertUser, rateAlerts, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function listFxLots(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fxLots).where(eq(fxLots.userId, userId)).orderBy(desc(fxLots.transactionDate));
}

export async function createFxLot(lot: InsertFxLot) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(fxLots).values(lot);
  return result;
}

export async function deleteFxLot(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(fxLots).where(and(eq(fxLots.id, id), eq(fxLots.userId, userId)));
}

export async function listRateAlerts(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rateAlerts).where(eq(rateAlerts.userId, userId)).orderBy(desc(rateAlerts.createdAt));
}

export async function listActiveRateAlerts(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rateAlerts).where(and(eq(rateAlerts.userId, userId), eq(rateAlerts.isActive, true)));
}

export async function createRateAlert(alert: typeof rateAlerts.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(rateAlerts).values(alert);
}

export async function deactivateRateAlert(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(rateAlerts).set({ isActive: false }).where(and(eq(rateAlerts.id, id), eq(rateAlerts.userId, userId)));
}

export async function markRateAlertTriggered(id: number, userId: number, rate: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(rateAlerts)
    .set({
      isActive: false,
      lastObservedRate: rate.toFixed(4),
      triggeredAt: new Date(),
    })
    .where(and(eq(rateAlerts.id, id), eq(rateAlerts.userId, userId)));
}
