import { randomUUID } from 'node:crypto';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  timestamp: string;
  correlationId: string;
}

export function apiSuccess<T>(
  message: string,
  data: T,
): ApiSuccessResponse<T> {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
    correlationId: randomUUID(),
  };
}
