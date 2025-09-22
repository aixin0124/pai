/*
 * 应用统一错误类型定义
 */
export type AppErrorType = 'NetworkError' | 'AuthError' | 'ModelError' | 'SensorError' | 'KVError' | 'UnknownError';

export class AppError extends Error {
  public type: AppErrorType;
  public cause?: unknown;
  public code?: number | string;

  constructor(type: AppErrorType, message: string, options?: { cause?: unknown; code?: number | string }) {
    super(message);
    this.type = type;
    this.cause = options?.cause;
    this.code = options?.code;
  }
}

export function toAppError(e: unknown, fallbackType: AppErrorType = 'UnknownError'): AppError {
  if (e instanceof AppError) return e;
  if (e instanceof Error) return new AppError(fallbackType, e.message, { cause: e });
  return new AppError(fallbackType, String(e));
}

// 便捷构造
export const Errors = {
  network(msg: string, cause?: unknown, code?: number | string) { return new AppError('NetworkError', msg, { cause, code }); },
  auth(msg: string, cause?: unknown, code?: number | string) { return new AppError('AuthError', msg, { cause, code }); },
  model(msg: string, cause?: unknown, code?: number | string) { return new AppError('ModelError', msg, { cause, code }); },
  sensor(msg: string, cause?: unknown, code?: number | string) { return new AppError('SensorError', msg, { cause, code }); },
  kv(msg: string, cause?: unknown, code?: number | string) { return new AppError('KVError', msg, { cause, code }); },
  unknown(msg: string, cause?: unknown, code?: number | string) { return new AppError('UnknownError', msg, { cause, code }); },
};
