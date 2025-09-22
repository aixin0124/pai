// 推荐历史缓存管理
// 简单使用分布式 KV (或内存) 记录最近 N 条推荐
import { kvGet, kvSet } from './distributedKVStore';

export interface RecommendationRecord {
  id: string;            // 唯一ID (时间戳 + 随机)
  time: number;          // 毫秒时间戳
  heartRate: number;
  respiratoryRate: number;
  list: string[];        // 推荐结果
  source: 'server' | 'local';
}

const KEY = 'recommend_history';
const MAX_LEN = 20;

async function loadAll(): Promise<RecommendationRecord[]> {
  const raw = await kvGet<string>(KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

export async function pushHistory(record: RecommendationRecord) {
  const all = await loadAll();
  all.unshift(record);
  if (all.length > MAX_LEN) all.length = MAX_LEN;
  await kvSet(KEY, JSON.stringify(all));
}

export async function getHistory(): Promise<RecommendationRecord[]> {
  return loadAll();
}

export async function clearHistory() {
  await kvSet(KEY, JSON.stringify([]));
}
