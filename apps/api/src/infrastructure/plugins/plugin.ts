import type { OpenAPIHono } from '@hono/zod-openapi';
import type { AppEnv } from '../../presentation/app-context';

/**
 * API 機能拡張プラグイン
 */
export interface AppPlugin {
  name: string;
  register: (app: OpenAPIHono<AppEnv>) => void;
}
