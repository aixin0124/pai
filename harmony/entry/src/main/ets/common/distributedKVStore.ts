// 分布式 KV Store 使用模板（需要在真机 & DevEco 环境下替换真实实现）
// 真实 API: import distributedKVStore from '@ohos.data.distributedKVStore';
// 初始化流程：
// const kvManager = distributedKVStore.createKVManager({ context: getContext(this), bundleName: 'com.example.healthrecommend' });
// kvManager.getKVStore({ storeId: 'appKV', securityLevel: distributedKVStore.SecurityLevel.S2 }, (err, store)=>{ ... })
// store.put(key,value) / store.get(key) / store.delete(key)
// 监听： store.on('dataChange', (changed)=> { ... })
// 本文件保留内存降级逻辑，避免在未接入 SDK 时编译报错。

interface KVLike { get<T=any>(key: string): Promise<T | undefined>; set(key: string, value: any): Promise<void>; delete(key: string): Promise<void>; }

class MemoryKV implements KVLike {
  private cache: Record<string, any> = {};
  async get<T=any>(key: string): Promise<T | undefined> { return this.cache[key]; }
  async set(key: string, value: any) { this.cache[key] = value; }
  async delete(key: string) { delete this.cache[key]; }
}

let kvInstance: KVLike = new MemoryKV();
let realAvailable = false;

export async function initDistributedKV() {
  if (realAvailable) return kvInstance;
  try {
    // 伪代码示例：
    // const kvManager = distributedKVStore.createKVManager({ context: getContext(this), bundleName: 'com.example.healthrecommend' });
    // kvManager.getKVStore({ storeId: 'appKV', securityLevel: distributedKVStore.SecurityLevel.S2 }, (err, store) => {
    //   if (err) { console.error('getKVStore failed', JSON.stringify(err)); return; }
    //   kvInstance = {
    //     async get(k){ return await new Promise(r=> store.get(k,(e,v)=> r(e?undefined:v))); },
    //     async set(k,v){ store.put(k,v); },
    //     async delete(k){ store.delete(k); }
    //   };
    //   realAvailable = true;
    // });
  } catch (e) {
    console.warn('Distributed KV init fallback to memory:', e);
  }
  return kvInstance;
}

export async function kvGet<T=any>(key: string) { return kvInstance.get<T>(key); }
export async function kvSet(key: string, value: any) { return kvInstance.set(key, value); }
export async function kvDelete(key: string) { return kvInstance.delete(key); }
