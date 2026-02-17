import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppEnv } from '../app-context';
import { getRequestId } from '../context-helpers';

/**
 * 統一エラーレスポンスを返す
 */
export const toErrorResponse = <TStatus extends ContentfulStatusCode>(
  c: Context<AppEnv>,
  code: string,
  message: string,
  status: TStatus = 500 as TStatus,
) => {
  return c.json(
    {
      code,
      message,
      requestId: getRequestId(c) ?? 'unknown',
      timestamp: new Date().toISOString(),
    },
    status,
  );
};
