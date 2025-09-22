// 全局错误与提示封装
import prompt from '@ohos.prompt';

export function showError(err: unknown, fallbackMsg: string = '操作失败') {
  const msg = (err as any)?.message || fallbackMsg;
  prompt.showToast({ message: msg });
}

export async function safeRun<T>(fn: () => Promise<T>, onError?: (e:any)=>void): Promise<T | undefined> {
  try { return await fn(); } catch (e) { if (onError) onError(e); else showError(e); }
}
