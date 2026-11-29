/**
 * Netlify Blobs data layer.
 *
 * Used when the API runs as a Netlify Function, where the local SQLite file is
 * read-only and Python/native setups aren't available. Each record is one JSON
 * blob keyed "<collection>/<id>"; numeric ids come from a per-collection
 * counter blob. Data persists across deploys.
 */
import { getStore } from "@netlify/blobs";
import type { IStorage } from "./storage";

type Rec = Record<string, any>;

const store = () => getStore({ name: "souljourney-data", consistency: "strong" });

async function nextId(collection: string): Promise<number> {
  const s = store();
  const key = `_counters/${collection}`;
  const current = ((await s.get(key, { type: "json" })) as { id: number } | null)?.id ?? 0;
  const id = current + 1;
  await s.setJSON(key, { id });
  return id;
}

async function getRec<T = Rec>(collection: string, id: string | number): Promise<T | undefined> {
  const v = await store().get(`${collection}/${id}`, { type: "json" });
  return (v ?? undefined) as T | undefined;
}

async function putRec(collection: string, id: string | number, rec: Rec) {
  await store().setJSON(`${collection}/${id}`, rec);
  return rec;
}

async function listRecs<T = Rec>(collection: string): Promise<T[]> {
  const s = store();
  const { blobs } = await s.list({ prefix: `${collection}/` });
  const recs = await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })));
  return recs.filter(Boolean) as T[];
}

async function create(collection: string, data: Rec) {
  const id = await nextId(collection);
  const now = new Date().toISOString();
  return putRec(collection, id, { ...data, id, createdAt: data.createdAt ?? now, updatedAt: now });
}

async function update(collection: string, id: number, data: Rec) {
  const existing = (await getRec(collection, id)) ?? { id };
  return putRec(collection, id, { ...existing, ...data, id, updatedAt: new Date().toISOString() });
}

const byDate = (a: Rec, b: Rec) =>
  new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();

const byBirth = (a: Rec, b: Rec) =>
  (a.year || 0) - (b.year || 0) || (a.month || 0) - (b.month || 0) || (a.day || 0) - (b.day || 0);

export class BlobStorage implements IStorage {
  async getUser(id: string) { return getRec<any>("users", id); }
  async upsertUser(user: any) {
    const existing = (await getRec("users", user.id)) ?? {};
    const now = new Date().toISOString();
    return putRec("users", user.id, { createdAt: now, ...existing, ...user, updatedAt: now }) as any;
  }

  async createBirthData(data: any) { return create("birthData", data) as any; }
  async getBirthDataByUserId(userId: string) {
    return (await listRecs("birthData")).filter((r) => r.userId === userId).sort(byDate)[0] as any;
  }
  async updateBirthData(id: number, data: any) { return update("birthData", id, data) as any; }
  async getAllBirthDataForBrowsing(userId?: string) {
    const all = await listRecs("birthData");
    return (userId ? all.filter((r) => r.userId === userId) : all).sort(byBirth) as any;
  }
  async getBirthData(id: number) { return getRec<any>("birthData", id); }
  async getBirthDataByYear(year: number) {
    return (await listRecs("birthData")).filter((r) => r.year === year).sort(byBirth) as any;
  }
  async getBirthDataByYearAndMonth(year: number, month: number) {
    return (await listRecs("birthData")).filter((r) => r.year === year && r.month === month).sort(byBirth) as any;
  }
  async getAvailableYears() {
    const years = (await listRecs("birthData")).map((r) => r.year).filter((y) => typeof y === "number");
    return Array.from(new Set(years)).sort((a, b) => b - a);
  }
  async deleteBirthData(id: number) { await store().delete(`birthData/${id}`); }

  async createChart(data: any) {
    return create("charts", { kpData: null, aiInterpretation: null, ...data }) as any;
  }
  async getChartByUserId(userId: string) {
    return (await this.getChartsByUserId(userId))[0];
  }
  async getChartsByUserId(userId: string) {
    return (await listRecs("charts")).filter((r) => r.userId === userId).sort(byDate) as any;
  }
  async getChartByBirthDataId(birthDataId: number) {
    return (await listRecs("charts")).find((r) => r.birthDataId === birthDataId) as any;
  }
  async getChartById(id: number) { return getRec<any>("charts", id); }
  async updateChart(id: number, data: any) { return update("charts", id, data) as any; }
  async deleteChart(id: number) {
    await store().delete(`charts/${id}`);
    return true;
  }

  async createProfile(data: any) { return create("profiles", data) as any; }
  async getProfileByUserId(userId: string) {
    return (await listRecs("profiles")).find((r) => r.userId === userId) as any;
  }
  async updateProfile(id: number, data: any) { return update("profiles", id, data) as any; }
  async getVisibleProfiles(excludeUserId?: string) {
    return (await listRecs("profiles")).filter((r) => r.isVisible && r.userId !== excludeUserId) as any;
  }

  async createMatch(data: any) { return create("matches", data) as any; }
  async getMatchesByUserId(userId: string) {
    return (await listRecs("matches")).filter((r) => r.userId === userId || r.matchedUserId === userId).sort(byDate) as any;
  }
  async updateMatchStatus(id: number, status: string) { return update("matches", id, { status }) as any; }
  async getMatchById(id: number) { return getRec<any>("matches", id); }

  async createInterpretation(data: any) { return create("interpretations", data) as any; }
  async getInterpretationsByChartId(chartId: number) {
    return (await listRecs("interpretations")).filter((r) => r.chartId === chartId) as any;
  }

  async createAdminSetting(data: any) { return putRec("adminSettings", data.settingKey, { ...data }) as any; }
  async getAdminSetting(key: string) { return getRec<any>("adminSettings", key); }
  async updateAdminSetting(key: string, value: any) {
    const existing = (await getRec("adminSettings", key)) ?? { settingKey: key };
    return putRec("adminSettings", key, { ...existing, settingValue: value, updatedAt: new Date().toISOString() }) as any;
  }
  async getAllAdminSettings() { return listRecs("adminSettings") as any; }
}
