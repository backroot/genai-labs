import type { OpenAPIHono } from '@hono/zod-openapi';
import type { AppPlugin } from './plugin';
import type { AppEnv } from '../../presentation/app-context';

/**
 * プラグイン登録器
 */
export class PluginRegistry {
  private readonly plugins: AppPlugin[] = [];

  public add(plugin: AppPlugin): void {
    this.plugins.push(plugin);
  }

  public apply(app: OpenAPIHono<AppEnv>): void {
    for (const plugin of this.plugins) {
      plugin.register(app);
    }
  }
}
