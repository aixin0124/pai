// 全局配置集中管理
export const SERVER_HOST: string = '<server-ip>';
export const SERVER_PORT: number = 8080; // 按需修改
export const USE_HTTPS: boolean = false; // 若部署了 HTTPS 改为 true

export const FEATURE_FLAGS = {
  useDistributedKV: true,
  useHealth: true,
  useAIEngine: true,
  mockMode: true // 初期为 true，可快速离线演示
};

export function baseUrl(): string {
  const schema = USE_HTTPS ? 'https' : 'http';
  return `${schema}://${SERVER_HOST}:${SERVER_PORT}`;
}
