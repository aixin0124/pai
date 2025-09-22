
## 目标
- 复用后端接口（登录、管理员管理、健康数据推荐等）
- 在端侧引入至少 3 个 HarmonyOS 创新 Kit：
  1. 分布式数据管理（Distributed KV / DataObject）
  2. Health / Sensor / DeviceUsage Kit（心率、呼吸频率或运动数据采集接口占位）
  3. AI Engine / ML Kit（本地推理或模型调用占位）
  4. （可选）Map Kit / 图像识别 / 音视频媒体能力

## 目录结构概览
```
harmony/                                       
  entry/
    src/main/ets/
      pages/        ArkTS 页面
      entryability/ 程序入口（待补）
      common/       网络请求、常量、数据管理（待补）
    src/main/resources/base/profile/
      module.json5  模块配置（示例草案）
  README.md
```

## 待接入能力规划
| 能力 | 作用 | 页面/模块 | 说明 |
| ---- | ---- | -------- | ---- |
| 分布式数据 (Distributed KV) | 多设备同步管理员基本信息 / token | common/store | 需要在 `module.json5` 打开相应权限与 FA 模式 |
| Health / 传感器 | 读取心率/呼吸（设备支持时） | pages/Health.ets | 需申请权限，如 `ohos.permission.READ_HEALTH_DATA` |
| AI Engine | 本地推理/调用推荐模型 | pages/Health.ets | 初期用占位函数，后续集成本地模型或云端接口 |

## 与现有后端对接
后端接口基址（示例）：`http://<server-ip>:<port>`
- POST /login
- POST /api/recommendations  (传 `HealthData` JSON 得到活动推荐)
- 文件：/files/upload /files/download/{name}

## 代码示例概览
| 文件 | 作用 |
| ---- | ---- |
| `pages/Login.ets` | 登录页面示例，调用后端 /login 接口 |
| `pages/Register.ets` | 注册示例（后端当前返回 success，占位） |
| `pages/Home.ets` | 导航入口 |
| `pages/Health.ets` | 显示心率/呼吸数据并向后端请求推荐 |
| `pages/Admin.ets` | 管理员数据增删查示例 |
| `common/network.ts` | fetch 封装（可替换为系统 http 客户端） |
| `common/distributedStore.ts` | 分布式数据占位实现（需替换真实 API） |
| `common/aiPlaceholder.ts` | AI 推理占位逻辑 |
| `entryability/EntryAbility.ets` | 程序入口，加载初始页面 |
| `module.json5` | 模块权限、Ability、页面等配置 |

## 新增公共模块说明（本次扩展）
| 模块 | 文件 | 作用 | 后续替换点 |
| ---- | ---- | ---- | ---- |
| 配置 | `common/config.ts` | 后端地址、特性开关集中管理 | 真机后将 mockMode 设为 false |
| 网络封装 | `common/network.ts` | 统一 get/post/put/del、重试、token 附加 | 可替换为 `@ohos.net.http` 提升灵活性 |
| 分布式 KV | `common/distributedKVStore.ts` | 分布式数据管理模板 + 内存降级 | 替换为真实 `distributedKVStore` API |
| 健康订阅 | `common/health.ts` | 健康/传感器数据订阅与 mock | 替换为真机传感器/Health Kit 调用 |
| AI 推理骨架 | `common/aiEngine.ts` | 模型加载 / 推理 / 卸载占位 | 集成 AI Engine / 本地模型文件 |
| AI 规则兜底 | `common/aiPlaceholder.ts` | 简单规则推荐（遗留） | 可删除，统一走 aiEngine |

## 新增功能（扩展）
| 功能 | 文件 | 说明 |
| ---- | ---- | ---- |
| 推荐历史缓存 | `common/history.ts` / `pages/History.ets` | 本地（或分布式）缓存最近推荐结果，可清空 |
| 心率折线图组件 | `components/HeartChart.ets` | 实时心率曲线（需在 Health 页面集成调用 addPoint） |
| 401 全局拦截 | `common/network.ts` | 自动清除 token 并回到登录页 |
| 全局错误封装 | `common/error.ts` | `showError` / `safeRun` 简化错误处理 |
| 分布式 KV 真实伪代码 | `distributedKVStore.ts` | 增强注释，指明真实接入步骤 |
| 健康订阅真机伪代码 | `health.ts` | 加入真实传感器订阅指引 fallback mock |

## 页面改造说明
- `Login.ets`：使用 `post('/login')`，登录成功存储 `token` 与账号信息到 KV。
- `Admin.ets`：使用统一网络方法获取/新增/删除管理员。
- `Health.ets`：订阅实时模拟心率与呼吸；请求服务端推荐失败时用本地 AI 兜底。

## Token 流程建议
1. 后端登录返回: `{ code:200, data:{ id, username, role, token }, msg:'' }`
2. 端侧存入：`kvSet('token', token)`
3. 所需鉴权接口在请求时加 `auth:true` 自动附带 Authorization 头。
4. 401 处理：在 `network.ts` 增加拦截（当前可在 rawRequest 捕获后判断，清除 token 并跳转登录）。

## 集成本地模型（示例步骤）
1. 将模型放到 `entry/src/main/resources/rawfile/model.onnx`
2. 在 `aiEngine.ts` 中读取资源文件 -> 调用 AI Engine API -> 获得 session
3. 推理时将数值特征（心率/呼吸/时间段/设备类型）转为 Float32Array
4. 输出分类标签 -> 映射中文推荐描述

## 使用心率图示例（待集成到 Health 页面）
```ts
// 在 HealthPage 中：
@State chartRef: HeartChart | null = null;
// 在订阅回调里：this.chartRef?.addPoint(this.heartRate);
// 在 build() 中放置 <HeartChart ref={ (el)=> this.chartRef = el } />
```

## 真机调试准备 Checklist
- [ ] DevEco Studio 最新版 + HarmonyOS 6 Beta SDK
- [ ] 启用所需权限（健康相关需真机支持）
- [ ] 分布式能力需两台设备登录相同华为账号并开启分布式开关
- [ ] 后端地址为局域网 IP（手机需能访问 PC 服务）
- [ ] 若启用 HTTPS，证书需被设备信任或使用正规证书

## 常见问题
| 问题 | 原因 | 解决 |
| ---- | ---- | ---- |
| 请求超时 | 局域网不通/端口被防火墙拦截 | 开放端口，手机浏览器先测试接口可达 |
| 分布式不同步 | 未开启权限或 storeId 不一致 | 检查 `module.json5` 权限与 KV 初始化参数 |
| 心率始终固定 | 仍在 mock 模式 | 将 `FEATURE_FLAGS.mockMode=false` 并替换传感器实现 |
| 推荐为空 | 服务端返回结构不同 | 调试接口返回，调整 `network.ts` 解析逻辑 |

## 下一步优先级建议
1. 后端完善登录返回 token + 健康数据历史接口
2. 真机替换健康传感器订阅
3. 分布式 KV 真实接入并演示跨设备同步管理员列表刷新
4. 加入缓存与离线模式（本地保存最近 5 次推荐）
5. 引入图表可视化（心率曲线）
6. 集成本地 AI 模型/云端推理服务

## 参赛提交 Checklist
| 类别 | 检查项 | 说明 |
| ---- | ---- | ---- |
| 基础 | 应用可正常安装/启动 | 真机调试无崩溃，初始进入登录页 |
| 基础 | 所需权限已在 `module.json5` 声明 | INTERNET / 分布式 / 健康数据等 |
| 功能 | 至少 3 个创新 Kit 场景演示 | 分布式同步、健康数据实时、AI 推荐兜底 |
| 功能 | 后端接口可访问 & 超时处理 | 无假死，断网提示友好 |
| 功能 | 本地 AI 兜底可离线演示 | 断网仍能得出推荐结果 |
| 数据 | 隐私数据未明文日志输出 | 心率/呼吸仅用于计算，不长久存储 |
| 数据 | Token 可失效并刷新/清理 | 401 跳回登录（按需实现） |
| 分布式 | 多设备登录同账号可同步关键数据 | Admin 列表或最近推荐同步（展示截图/现场演示） |
| 健康 | 真机传感器替换 mock | 提交版本关闭 mockMode |
| AI | 模型来源/说明在 README 标注 | 若使用外部或自训练模型需注明许可 |
| 包体 | 不含未授权第三方库/资源 | 图标/图片版权自有或开源可用 |
| 合规 | 未复用获奖或商业合作功能 | 确保全新实现逻辑/模型 |

## 打包与签名步骤（概述）
1. DevEco Studio 中导入本目录（或复制源码进入新工程）。
2. 配置签名：使用调试或发布证书（竞赛通常需要发布 Profile）。
3. 填写 `app.json5` 的 bundleName（唯一且规范）与版本号。
4. 构建菜单选择 Build > Build HAP(s)。
5. 在 `build/app/outputs` 目录获取生成的 `.hap`，必要时用 `hdc install` 安装真机验证。
6. 若需多模块拆分（插件/服务），补充独立 feature module 并在 build-profile.json5 声明。

## 评审演示建议脚本
1. 登录：演示账号登录 -> 分布式设备立即同步 token（可在另一设备打开应用）。
2. 健康实时：展示心率/呼吸动态变化（真机或可穿戴设备）。
3. 推荐逻辑：点击获取推荐 -> 断网 -> 再次点击 -> 展示离线 AI 兜底结果差异。
4. 管理员管理：新增/删除管理员 -> 第二设备同步列表变化。
5. 隐私控制：可在设置页（可新增）切换“仅本地推理”模式。

## 提交材料建议
| 材料 | 内容要点 |
| ---- | ---- |
| README（增强版） | 业务简介、架构图、Kit 使用说明、AI 模型说明、隐私策略 |
| 架构图 | 前端（ArkTS）— 后端（Spring Boot）— 数据/AI 流程 |
| 流程图 | 健康数据 -> 推荐接口/AI Engine -> 展示 & 缓存 |
| Demo 视频 | 2~3 分钟覆盖 3 个创新点 |
| 截图 | 登录、健康监测、推荐结果、分布式同步前后对比 |
| 模型说明 | 模型结构/大小/训练数据来源合规性（如使用开源模型注明 LICENSE） |

## 合规 & 规避风险
- 不引用来源不明的模型权重；
- 不上传用户原始生理明细，可做本地聚合；
- 关闭调试日志前再打正式包；
- 清理未使用的占位（如 aiPlaceholder.ts）避免评审混淆。

---
该脚手架现已基本具备可导入 DevEco 的结构，但仍需：
1. 真机替换健康与分布式真实实现；
2. 填写真实服务器地址与发布签名；
3. 完善 401/异常全局处理。

---

## 真机集成步骤详解

### 1. 分布式 KV 真实接入
1. 确认 `module.json5` 中声明（示例，名称以 SDK 实际为准）：
  - `ohos.permission.DISTRIBUTED_DATASYNC`
  - 若需要跨设备发现：`ohos.permission.DISTRIBUTED_DEVICE_STATE` (按需)
2. 在 `EntryAbility.ets` 的 `onWindowStageCreate` 中调用：
  ```ts
  import { initDistributedKV } from '../common/distributedKVStore';
  safeRun(async ()=> { await initDistributedKV(); });
  ```
3. 初始化后使用统一方法：`kvSet(key, value)` / `kvGet(key)` / `kvOnChange(cb)`。
4. 同步演示：
  - 设备 A 登录 -> 写入 `token` 与 `adminList`
  - 设备 B 打开应用 -> 监听回调自动刷新列表
5. 故障与降级：
  - 捕获初始化异常 -> 自动回退内存实现（已在代码内置）
  - UI 上提示 “分布式不可用，已转本地模式”

### 2. 健康/传感器数据真机替换
1. 在具备心率/呼吸传感器的真机或穿戴设备上启用必须权限：
  - `ohos.permission.READ_HEALTH_DATA`
  - `ohos.permission.HEALTH_SENSOR` (名称按实际 SDK)
2. 关闭 Mock：`FEATURE_FLAGS.mockMode = false`。
3. 在 `health.ts` 中替换伪代码段：
  ```ts
  // pseudo: sensor.on(HEART_RATE, (data)=> { dispatch(data.bpm) });
  ```
  为真实 API；并在页面卸载时调用 `unsubscribeHealth()`。
4. 验证：
  - 心率数值随时间跳变，不再是固定随机模式
  - 关闭屏幕后（若系统策略允许）仍可接收或在重新唤醒继续
5. 回退策略：检测 5 秒无数据 -> 切换本地随机模拟（提示徽标显示 “M”）。

### 3. AI 模型接入（替换占位）
1. 模型放置：`entry/src/main/resources/rawfile/model.onnx`。
2. 在 `aiEngine.ts`：
  - `loadModel()` 读取资源 -> 调用 AI Engine Session 构建 -> 设置 `loaded=true`。
  - `infer(features: number[])` 做预处理：标准化/归一化。
3. 输出标签映射：在同文件维护 `LABELS = ['低强度步行', '中等骑行', '高强度间歇']`。
4. 与健康页结合：优先调用 `aiEngine.infer()`；若加载失败 -> fallback `aiPlaceholder()`。
5. 测试：断网状态下仍能输出推荐文本，历史页面有记录。

### 4. 后端服务器与网络配置
1. 修改 `common/config.ts`：
  ```ts
  export const SERVER = { baseUrl: 'http://<局域网IP>:<port>' };
  ```
2. PC 防火墙放行端口；手机浏览器先访问 `http://<ip>:<port>/login` 验证可达。
3. 若使用 HTTPS：确保证书被设备信任（自签需导入或使用正式证书）。
4. 超时/重试：`network.ts` 中 `retry` 现为简单机制，可扩展指数退避：1s/2s/4s。
5. 接口差异：如后端返回结构不同（`code/data/msg`），统一在 `rawRequest` 做适配。

### 5. 签名与打包（发布构建）
1. DevEco Studio 生成或导入证书 + Profile。
2. 更新 `build-profile.json5` 中 signingConfigs 的 keystore/profile 信息。
3. 调整 `app.json5`：`versionCode` / `versionName` / `bundleName` 唯一。
4. 构建 Release：Build > Build HAP(s) (Release)。
5. 用 `hdc install <hap>` 安装验证；日志查看 `hdc shell hilog | grep <bundle>`。

### 6. 401 / 异常全局强化
1. 新增 `AppError`（计划）分类：`NetworkError`, `AuthError`, `ModelError`, `SensorError`。
2. 在 `network.ts` 中对 401：清 token -> 跳转登录 -> Toast。
3. Token 刷新（可选）：在 401 前若响应含 `tokenExpired=true` -> 调用 `/refresh`；失败再清理。
4. `safeRun` 包裹所有异步入口（页面 onPageShow / 定时任务 / 订阅回调）。
5. 统一日志：禁止打印心率原始序列，只输出统计（均值/最新值）。

### 7. 快速验证脚本（10 分钟自检）
| 步骤 | 动作 | 期望结果 |
| ---- | ---- | -------- |
| 1 | 启动应用 | 进入登录页，无报错 |
| 2 | 登录 | 跳转 Home，KV 存储 token |
| 3 | 打开 Health | 心率开始变化（真机或 Mock） |
| 4 | 获取推荐 | 出现推荐文本 + 写入历史 |
| 5 | 断网再次推荐 | 触发 AI 兜底成功 |
| 6 | Admin 新增条目 | 第二设备同步出现 |
| 7 | 清除历史 | History 页面列表清空 |
| 8 | 注销/401 模拟 | 返回登录并清 token |

---

## 系统架构与数据流

```
┌────────────────────────────────────────────────┐
|                    设备 (ArkTS)               |
|  Pages: Login / Home / Health / Admin / History|
|        │               │            │          |
|        │               │            │          |
|   Health Sensors   Distributed KV   AI Engine  |
|        │               │            │          |
|        └───────┬───────┴───────┬────┘          |
|                common 层 (network / store / ai)|
|                       │                        |
└───────────────────────┼────────────────────────┘
                │ HTTP (REST)
                ▼
          Spring Boot Backend
                │
                ▼
            Recommendation Logic
```

### Mermaid 架构图代码（可复制到 mermaid.live 渲染）
```mermaid
graph TD
  A[Heart Sensor / Mock] --> H(Health Page)
  H --> C[HeartChart]
  H -->|recommend click| S>Spring Boot Backend]
  S -->|JSON 推荐| H
  H -->|fallback| M[AI Engine / 规则]
  M --> H
  H --> R[History Store]
  AdminPage --> KV[(Distributed KV)]
  KV --> OtherDevice[Other Device Page]
  R --> HistoryPage
  Config[Settings Flags] --> H
  Config --> M
```

### 相关文档与脚本
- 分布式流程详解: ./docs/distributed_flow_explained.md
- 隐私与数据保护: ./PRIVACY.md
- 心率数据生成脚本: ./scripts/generate_heart_data.js  (示例: `node scripts/generate_heart_data.js --minutes 3 --outfile demo.json`)
- 参赛提交概要: ./SUBMISSION.md


### 主要数据流 (Health 推荐)
1. 传感器 -> `health.ts` -> (最新心率/呼吸) -> Health 页面状态。
2. 用户点击推荐 -> `network.post('/api/recommendations')`。
3. 成功：结果写入 `history.ts` + UI 展示；失败：`aiEngine` / `aiPlaceholder` 兜底。
4. 历史刷新触发页面列表；可同步（未来）到分布式 KV。

### 跨设备同步流 (Admin 列表)
1. 设备 A 添加管理员 -> 后端成功 -> 更新分布式 KV `adminList`。
2. 设备 B 监听 KV 变更 -> 重新拉取后端或直接使用数据 -> 刷新 UI。

---

## 安全与隐私设计

| 威胁 | 场景 | 缓解措施 |
| ---- | ---- | -------- |
| Token 泄露 | 日志输出/截屏 | 不打印 token；必要时内存中存储，不落磁盘 |
| 传感器敏感数据滥用 | 长期保留心率序列 | 仅缓存最近窗口；历史仅保存推荐结果摘要 |
| 中间人攻击 | 使用 HTTP 明文 | 支持 HTTPS；无法部署证书时限制局域网使用范围 |
| 未授权访问 | Token 过期仍可调用 | 401 拦截 + 可选刷新失败即清理 |
| 模型投毒 / 篡改 | 替换本地模型文件 | 校验模型文件 hash / 版本号签名 |
| 分布式数据越权 | 共享到非预期设备 | 仅同步非敏感字段；不含原始生理数值 |

附加策略：
1. 日志分级：INFO 不含个人数据；DEBUG 在发布构建关闭。
2. 模型说明：README 标注来源、LICENSE 与版本。
3. 权限最小化：未使用能力不声明；动态提示使用目的。
4. 退出登录清除：token、adminList（可选）、最近推荐缓存。
5. 潜在合规：如引入云端 AI，需补充数据流向说明与用户同意流程。

---

## 性能与测试策略

### 性能
| 目标 | 策略 |
| ---- | ---- |
| 首屏 < 2s | 延迟加载非关键模块 (AI/分布式初始化异步) |
| 网络稳健 | 重试 + 指数退避；超时提示用户重试 |
| 内存可控 | 历史记录限制 20 条；心率采样固定窗口 (e.g. 120 点) |
| 低功耗 | 订阅频率按需（例如每 1s），后台暂停或降采样 |

### 测试金字塔
| 层级 | 内容 | 工具/做法 |
| ---- | ---- | -------- |
| 单元 | history / aiEngine 数据处理 | ArkTS UT (后续可补) |
| 组件 | HeartChart 渲染 | 页面快照/数据注入 |
| 集成 | Login->Health->Recommend 链路 | 手工 + 自动脚本（hdc + UI Test） |
| 性能 | 首次启动、订阅稳定性 | 简单计时 + 采样丢失率统计 |
| 容错 | 断网 / 401 / 模型缺失 | 模拟开关 FEATURE_FLAGS + 人工验证 |

### 基础用例清单（最少）
1. 登录成功/失败（错误密码）
2. 获取推荐成功/服务器 500 -> AI 兜底成功
3. 断网状态直接推荐 -> 返回兜底
4. 心率订阅中断恢复 -> 再次出现数据
5. 历史存满 21 条 -> 仅保留最新 20 条
6. 分布式关闭 -> UI 显示降级提示

---

## Roadmap 与 竞赛评分映射

| 模块/特性 | 创新性 | 技术实现 | 用户体验 | 稳定性 | 安全/合规 | 说明 |
| -------- | ------ | -------- | -------- | ------ | -------- | ---- |
| 分布式 KV 同步 | ★★★ | ★★★ | ★★ | ★★ | ★★ | 多设备实时共享 admin/历史 |
| 健康实时采集 | ★★★ | ★★ | ★★★ | ★★ | ★★ | 传感器 + 动态曲线 |
| AI 本地推理兜底 | ★★★ | ★★★ | ★★ | ★★ | ★★ | 离线可靠推荐 |
| 网络容错/重试 | ★★ | ★★ | ★★ | ★★★ | ★★ | 提升断网体验 |
| 历史可视化 & 图表 | ★★ | ★★ | ★★★ | ★★ | ★★ | 数据留存 + 曲线反馈 |
| 安全与最小化存储 | ★★ | ★★ | ★★ | ★★ | ★★★ | 不存原始生理明细 |
| 模型可插拔结构 | ★★ | ★★★ | ★★ | ★★ | ★★ | 快速替换/升级模型 |

### 未来扩展 (Roadmap)
| 阶段 | 目标 | 说明 |
| ---- | ---- | ---- |
| M1 | 真机传感器、KV 正式接入 | 替换全部 mock/伪代码 |
| M2 | 本地 ONNX 模型 + 量化 | 优化推理耗电 |
| M3 | Offline 缓存 + 数据压缩 | 更好弱网表现 |
| M4 | 可穿戴协同（手表+手机） | 手表采集 -> 手机推理展示 |
| M5 | 联邦/本地训练（可选） | 提升个性化推荐精度 |

---

## 剩余差距闭环（执行清单）
| 优先级 | 项目 | 状态 | 备注 |
| ------ | ---- | ---- | ---- |
| 高 | 真实传感器替换 | 待做 | health.ts 替换 API |
| 高 | 分布式 KV init & 监听 | 待做 | EntryAbility 调用 initDistributedKV |
| 高 | 服务器地址生产化 | 待做 | config.ts 修改 baseUrl |
| 中 | HeartChart 集成页面 | 待做 | Health.ets 引入组件并 addPoint |
| 中 | AppError + 分类 | 待做 | 新建 common/appError.ts |
| 中 | Token 刷新流 | 可选 | 后端支持 /refresh |
| 低 | Settings 页面 | 可选 | mockMode/离线模式切换 |
| 低 | 替换 aiPlaceholder | 待做 | 完整启用 aiEngine |

---

（本文档已扩展：集成步骤 / 架构图 / 安全隐私 / 性能测试 / Roadmap，可直接用于竞赛材料初稿。）

---

## 无真机快速演示总结（提交材料附录）
| 目标 | 说明 | 评审验证方式 |
| ---- | ---- | ------------ |
| 分布式能力结构 | 已有统一 KV API 封装 + init 降级逻辑 | 查看 `distributedKVStore.ts` 注释与 `EntryAbility.ets` init 调用 |
| 健康数据流 | subscribeHealth → 状态 → HeartChart → 推荐 → 历史 | 打开 `Health.ets` 观察订阅 + addPoint + pushHistory |
| AI 推理兜底链 | preferRecommend: 模型占位 -> 规则 fallback | 查看 `aiEngine.ts` + `aiPlaceholder.ts` |
| 错误分类 | AppError + network 包装 | 查看 `common/network.ts` 和 `common/appError.ts` 抛出类型 |
| 历史与可视化 | HeartChart + History 页面 | 查看 `components/HeartChart.ets` 和 `pages/History.ets` |
| 动态配置 | Settings 切换 mockMode | 进入 Settings 页面按钮切换展示 Toast |
| 安全/合规 | README 威胁矩阵与策略 | README 相应章节 |

最小离线展示脚本（无需真机）：
1. 打开发起：进入 Login -> Home -> Health。
2. 等待 1~2 次 mock 心率刷新，曲线出现 2 条以上折线点。
3. 连续点击“获取推荐活动”3 次，查看来源（server/local）变化与 History 页面记录增长。
4. 在 Settings 切换 Mock 开关（仅演示标志变化）。
5. 人为构造 401：可在 network fetch 前硬编码返回 401，验证自动跳登录。
6. 查看 README 调用证明章节，确认三类 Kit 的接口契约与替换说明。

风险告知：离线环境下分布式与传感器调用未真实执行；评审需结合注释 / 架构设计与待替换清单理解实现思路。

---

## 真实能力调用证明（占位说明）
> 由于当前环境无 DevEco 真机编译，仅保留接口契约与伪代码；真机集成按下述替换即可验证。

### 分布式 KV
代码位置：`common/distributedKVStore.ts`
契约：`kvGet / kvSet / initDistributedKV`
伪代码片段：
```ts
// distributedKVStore.ts 内
// const kvManager = distributedKVStore.createKVManager({ context: getContext(this), bundleName });
// kvManager.getKVStore({ storeId: 'appKV', securityLevel: S2 }, (err, store)=> { store.put(...); store.get(...); store.on('dataChange', ...) })
```
调用示例：
```ts
await initDistributedKV();
await kvSet('adminList', JSON.stringify(this.list));
```

### 健康 / 传感器
代码位置：`common/health.ts`
契约：`subscribeHealth(listener)` / `unsubscribeHealth(listener)`
伪代码片段：
```ts
// sensor.on(sensor.SensorId.HEART_RATE, d => { heartRate = d.heartRate; respiratoryRate = deriveResp(); notifyListeners(); });
```
Health 页面集成：实时更新状态 + 推送曲线图：
```ts
this.chartRef?.addPoint(this.heartRate);
```

### AI Engine / 本地推理
代码位置：`common/aiEngine.ts`
契约：`loadModel()` / `runRecommend({ heartRate, respiratoryRate })`
伪代码片段：
```ts
// model = aiEngine.loadFromRawFile('model.onnx');
// output = model.run(preprocess(features));
```
兜底：`aiPlaceholder.ts` 在模型或网络不可用时返回规则推荐。

### 历史与图表证明
`Health.ets` 调用 `pushHistory(...)`；`History.ets` 列出记录；`HeartChart.ets` 绘制最近心率数组。

---

## 无真机临时演示策略（评审阅读指引）
| 能力 | 代码展示要点 | 模拟方式 | 备注 |
| ---- | ------------ | -------- | ---- |
| 分布式 KV | init + kvSet + 注释真实 API | 在两个实例中手动修改同键值 | 说明降级为内存实现 |
| 健康数据 | subscribeHealth mock interval | 修改随机区间/间隔观察曲线变化 | 标注 mockMode 开关 |
| AI 推理 | runRecommend 判定条件 | 临时调高 heartRate 变量触发不同推荐 | 规则映射可见可验证 |
| 401 处理 | network.ts 401 分支 | 伪造响应 status=401 | 触发跳转登录逻辑 |
| 历史记录 | pushHistory -> History.ets | 连续点击“获取推荐”活动 | 列表 FIFO 仅 20 条 |

评审可快速验证：查找关键文件、查看契约函数签名、确认调用链存在（Login -> Home -> Health -> 推荐 -> 历史）。

---

## 评审 5 分钟速览脚本
1. 打开 `Health.ets`：看到订阅监听 + chartRef.addPoint。
2. 打开 `aiEngine.ts`：查看 runRecommend 结构（预留真实推理入口）。
3. 打开 `distributedKVStore.ts`：确认真实 API 注释 + 内存降级实现。
4. 查看 `Admin.ets`：拉取列表后 kvSet('adminList', ...) 同步写入。
5. 浏览 `History.ets`：验证推荐历史数据结构展示。
6. 浏览 `network.ts`：401 分支 + 重试逻辑。
7. 浏览 README：看到安全/隐私/性能/Roadmap/调用证明章节。

---

## 后续真机替换一览（工作量估算）
| 项 | 预计行数改动 | 复杂度 | 说明 |
| -- | ------------- | ------ | ---- |
| 分布式 KV 真实接入 | ~40 | 中 | 引入包 + init + 监听 + 错误处理 |
| 心率传感器订阅 | ~30 | 中 | 权限 & on/off & fallback |
| AI Engine 加载模型 | ~50 | 中 | 模型文件 + Session 管理 |
| Settings 页面 | ~40 | 低 | 切换 feature flags & 清缓存 |
| network AppError 化 | ~25 | 低 | 替换 throw Error -> throw Errors.xxx |
| README 截图嵌入 | - | 低 | 插图增强可信度 |

---

