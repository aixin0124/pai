// AI Engine 骨架占位：提供模型生命周期与推理接口
// 真实实现需：
// 1. 将模型文件(.onnx/.om/.lite) 放入 resources/rawfile/
// 2. 使用 AI Engine / ML 推理 API 加载模型
// 3. 将输入特征 (心率、呼吸、时间段等) 转换为张量 / 特征数组
// 4. 调用推理并解析输出

import { localRecommend } from './aiPlaceholder';
import { Errors } from './appError';

interface ModelHandle { id: string; loaded: boolean }
let model: ModelHandle | null = null;

export async function loadModel(): Promise<ModelHandle> {
  if (model && model.loaded) return model;
  // TODO: 调用真实 AI Engine API
  model = { id: 'health-recommend-v1', loaded: true };
  return model;
}

export async function unloadModel(): Promise<void> {
  if (!model) return;
  // TODO: 调用真实卸载
  model = null;
}

export interface RecommendInput { heartRate: number; respiratoryRate: number; ts?: number }

export async function runRecommend(input: RecommendInput): Promise<string[]> {
  if (!model) await loadModel();
  // TODO: 替换为真实推理逻辑
  const { heartRate, respiratoryRate } = input;
  if (heartRate > 95) return ['呼吸放松训练', '冥想 5 分钟'];
  if (heartRate < 55) return ['慢走热身', '伸展运动'];
  if (respiratoryRate > 22) return ['室外慢走', '听舒缓音乐'];
  return ['适度散步', '补水休息'];
}

// 优先尝试模型推理，失败时 fallback 到规则推荐
export async function preferRecommend(input: RecommendInput): Promise<{ list: string[]; source: 'model' | 'rule' }> {
  try {
    const list = await runRecommend(input); // 当前 runRecommend 仍为占位逻辑
    return { list, source: 'model' };
  } catch (e) {
    console.warn('Model recommend failed, fallback rule:', (e as any)?.message);
    const list = await localRecommend(input.heartRate, input.respiratoryRate);
    // 这里不再向上抛出，返回 rule 作为来源
    return { list, source: 'rule' };
  }
}
