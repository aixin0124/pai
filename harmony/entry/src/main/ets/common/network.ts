// 网络请求封装（可后续替换为 @ohos.net.http 更底层实现）
import { baseUrl } from './config';
import { distributedStore } from './distributedStore';
import router from '@ohos.router';
import { Errors, AppError } from './appError';

interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  retry?: number;
  auth?: boolean; // 是否需要附带 token
}

const DEFAULT_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json'
};

async function getToken(): Promise<string | undefined> {
  return await distributedStore.get('token');
}

async function handleUnauthorized() {
  await distributedStore.delete('token');
  await distributedStore.delete('account');
  // 避免多次跳转：简单判断当前路径（router 没有直接API，可用 try/catch 忽略）
  try { router.replaceUrl({ url: 'pages/Login' }); } catch (_) {}
}

async function rawRequest(path: string, options: RequestOptions = {}): Promise<any> {
  const url = path.startsWith('http') ? path : `${baseUrl()}${path}`;
  const headers: Record<string, string> = { ...DEFAULT_HEADERS, ...(options.headers || {}) };
  if (options.auth) {
    const token = await getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions: any = { method: options.method || 'GET', headers };
  if (options.body !== undefined) {
    fetchOptions.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  let attempt = 0;
  const maxRetry = options.retry ?? 0;
  let lastError: any = null;
  while (attempt <= maxRetry) {
    try {
      const res = await fetch(url, fetchOptions);
      let data: any = null;
      try { data = await res.json(); } catch (_e) { /* 可能是空响应 */ }

      if (res.status === 401) {
        await handleUnauthorized();
        throw Errors.auth('未授权(401)', undefined, 401);
      }

      if (!res.ok) {
        const msg = data?.msg || res.statusText || '请求失败';
        throw Errors.network(`${res.status} ${msg}`, undefined, res.status);
      }

      // 若后端统一返回结构 { code, data, msg }
      if (data && Object.prototype.hasOwnProperty.call(data, 'code')) {
        if (data.code === '200' || data.code === 200) {
            return data.data !== undefined ? data.data : data; // 优先返回 data 字段
        }
        if (data.code === 401) {
          await handleUnauthorized();
          throw Errors.auth(data.msg || '未授权', undefined, 401);
        }
        throw Errors.network(data.msg || '业务错误', undefined, data.code as any);
      }

      return data;
    } catch (e) {
      lastError = e instanceof AppError ? e : Errors.network((e as any)?.message || '网络错误', e);
      attempt++;
      if (attempt > maxRetry) break;
      await new Promise(r => setTimeout(r, 200 * attempt)); // 线性回退
    }
  }
  throw (lastError instanceof AppError ? lastError : Errors.network('未知网络错误', lastError));
}

export async function get(path: string, options: RequestOptions = {}) {
  return rawRequest(path, { ...options, method: 'GET' });
}
export async function post(path: string, body?: any, options: RequestOptions = {}) {
  return rawRequest(path, { ...options, method: 'POST', body });
}
export async function put(path: string, body?: any, options: RequestOptions = {}) {
  return rawRequest(path, { ...options, method: 'PUT', body });
}
export async function del(path: string, options: RequestOptions = {}) {
  return rawRequest(path, { ...options, method: 'DELETE' });
}

// 兼容旧方法
export async function apiRequest(path: string, options: Record<string, any> = {}): Promise<any> {
  return rawRequest(path, options);
}
