# 分布式数据同步与降级流程详解

> 版本: 1.0  
> 适用范围: 当前参赛原型（含分布式 KV 占位 + 内存降级）

## 1. 目标
在多设备（手机 / 平板 / 可穿戴）之间共享少量状态（如管理员列表、全局配置 / Flags、最近一次推荐策略参数），并保证：
- 有分布式能力时：读写实时同步
- 无能力 / 授权失败：应用继续运行（内存 Fallback）
- 逻辑调用方无需了解底层差异（统一 API）

## 2. 分层结构
```
UI Pages (Admin / Settings / Health)
        │
        ▼
 distributedKVStore.ts (抽象 + 降级)   <-- 仅暴露 kvGet/kvSet/subscribe
        │          │
        │          ├─ 尝试真实 Distributed KV 能力 (tryInit)
        │          └─ 失败：构造 MemoryAdapter
        │
        ▼
 Adapter 接口 (put/get/on)  ← 未来可扩展: EncryptedAdapter / CloudAdapter
```

## 3. 初始化流程（时序）
```
EntryAbility.onWindowStageCreate
        │
        ├─ initDistributedKV()
        │      │
        │      ├─ try { request distributedKVStore } ── 成功 ─┐
        │      │                                              │
        │      └─ catch (任何异常) → fallback=MemoryAdapter   │
        │                                                     │
        └─ UI Pages 继续启动 <────────────────────────────────┘
```

## 4. 读写路径
```
Admin Page → kvSet('adminList', json)
        │
        ▼
 distributedKVStore.ts.kvSet
        │
   if (realStore) store.put(key,value)
   else memory[key]=value
```
读取：
```
kvGet(key) → realStore? await store.get(key) : memory[key]
```

## 5. 监听同步（规划）
```
subscribe(key, cb)
   if (realStore) realStore.on('change', filter key, cb(newValue))
   else memoryAdapter.pushListener(key, cb)
```
- 当前原型：接口已预留，内存实现可后续补
- 评审价值：展示“多设备实时共享”能力接入路径

## 6. 错误与降级策略
| 场景 | 触发 | 行为 | 用户提示 |
|------|------|------|----------|
| 能力不存在 | 低版本设备 / 权限关闭 | 捕获异常 + fallback | Toast: 已进入降级模式 |
| 写入失败 | 存储异常 | 报错 AppError(Network/IO) | UI 显示错误条 |
| 数据不一致 | 跨设备竞争写 | 后写覆盖（简单策略） | 规划：引入版本号冲突提示 |

## 7. 数据一致性与冲突（扩展规划）
| 级别 | 策略 | 成本 | 场景 |
|------|------|------|------|
| L1 | Last-Write-Wins | 低 | 管理员列表设置类 |
| L2 | Version / ETag | 中 | 配置对象并发修改 |
| L3 | CRDT / Merge | 高 | 多用户协同编辑（暂不需要） |

## 8. 安全与隐私
- 当前仅存储非敏感演示数据（管理员名称 / Flags）
- 真机启用后：
  - 若包含敏感字段 → Adapter 前加 EncryptWrapper
  - 提供“清空同步数据”入口
  - 日志脱敏（不输出 value 内容）

## 9. 性能考虑
| 点 | 说明 |
|----|------|
| 频繁写 | UI 层节流（如心率不直接写 KV） |
| 序列化 | JSON.stringify 小对象成本低，可内联 | 
| 批处理 | 未来可支持 kvSetBatch(keys) 降低往返 | 
| 监听回调 | 去抖处理高频事件 | 

## 10. 与推荐/AI 模块的协同
- 推荐结果本身不入 KV（避免噪声/频繁写）
- 仅写入：策略选择参数、管理员配置
- AI 引擎可读取 Flags（来自 KV 同步）切换本地/远端策略权重

## 11. 未来迭代清单
- [ ] subscribe 内存适配完整实现
- [ ] 引入版本号 (value + _v)
- [ ] ETag 冲突检测 + 重试
- [ ] 加密适配器 (AES/GCM + 设备级密钥)
- [ ] 批量操作 API (kvSetBatch / kvGetBatch)
- [ ] 监听事件统一去抖 (leading + trailing)
- [ ] 远程审计日志（不含敏感值）

## 12. 快速调用示例
```ts
import { kvGet, kvSet } from '../common/distributedKVStore';

async function addAdmin(name: string){
  const raw = await kvGet('adminList');
  const list = raw ? JSON.parse(raw) : [];
  list.push({ name, addedAt: Date.now() });
  await kvSet('adminList', JSON.stringify(list));
}
```

## 13. 视觉化（Mermaid）
```mermaid
sequenceDiagram
  participant UI as AdminPage
  participant API as distributedKV (Facade)
  participant D as DeviceKV
  participant M as MemoryFallback

  UI->>API: kvSet('adminList', json)
  alt Real KV 可用
    API->>D: put(key,value)
    D-->>API: ok
  else 降级
    API->>M: memory[key]=value
    M-->>API: ok
  end
  API-->>UI: resolve()
```

---
**结论**：通过统一门面 + 早期降级，我们在无真实分布式环境下仍可验证调用链与页面交互，为后续真机接入留下清晰、低风险的扩展点。
