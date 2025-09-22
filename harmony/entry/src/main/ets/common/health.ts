// 健康 / 传感器数据订阅占位
// 真机实现步骤示例：
// 1. 引入传感器或健康数据 API（示例 import sensor from '@ohos.sensor'; 或健康 Kit 对应包）
// 2. 检查设备支持 & 权限申请
// 3. 调用心率传感器订阅方法 sensor.on(sensor.SensorId.HEART_RATE, callback)
// 4. 解析回调结果 -> heartRate / respiratoryRate
// 5. 取消订阅时调用 sensor.off(...)
// 当前为 mock 模式，提供演示；关闭 mockMode 后需补充真实逻辑

import { FEATURE_FLAGS } from './config';

export interface HealthSample { timestamp: number; heartRate: number; respiratoryRate: number }

type Listener = (sample: HealthSample) => void;
let listeners: Listener[] = [];
let mockTimer: number | undefined;
let realSubscribed = false;

async function startRealSubscribe() {
  if (realSubscribed) return;
  // try {
  //   // 示例伪代码（需替换为真实 API）
  //   sensor.on(sensor.SensorId.HEART_RATE, (data) => {
  //     const sample: HealthSample = {
  //       timestamp: Date.now(),
  //       heartRate: data.heartRate ?? 70,
  //       respiratoryRate: 18 // 若无法直接获取，可后端推算或使用其它传感器
  //     };
  //     listeners.forEach(l => l(sample));
  //   });
  //   realSubscribed = true;
  // } catch (e) {
  //   console.error('Real sensor subscribe failed, fallback to mock', e);
  //   startMock();
  // }
  // 暂使用 mock 兜底
  startMock();
}

function startMock() {
  if (mockTimer) return;
  mockTimer = setInterval(() => {
    const sample: HealthSample = {
      timestamp: Date.now(),
      heartRate: 60 + Math.round(Math.random() * 40),
      respiratoryRate: 16 + Math.round(Math.random() * 6)
    };
    listeners.forEach(l => l(sample));
  }, 5000) as unknown as number;
}

function stopMock() {
  if (mockTimer) { clearInterval(mockTimer as any); mockTimer = undefined; }
}

export function subscribeHealth(listener: Listener) {
  listeners.push(listener);
  if (FEATURE_FLAGS.mockMode) {
    startMock();
  } else {
    startRealSubscribe();
  }
}

export function unsubscribeHealth(listener: Listener) {
  listeners = listeners.filter(l => l !== listener);
  if (listeners.length === 0) {
    stopMock();
    // if (realSubscribed) { sensor.off(sensor.SensorId.HEART_RATE); realSubscribed = false; }
  }
}

export function stopAllHealth() {
  stopMock();
  listeners = [];
  // if (realSubscribed) { sensor.off(sensor.SensorId.HEART_RATE); realSubscribed = false; }
}
