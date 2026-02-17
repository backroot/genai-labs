# Architecture

## Onion Architecture (API)

- `domain`: エンティティ、リポジトリポート、LLMポート
- `application`: ユースケース
- `infrastructure`: Prisma, LiteLLM, JWT, ログ, 回復性
- `presentation`: Hono ルート、ミドルウェア、OpenAPI

依存方向は外側 -> 内側のみです。

## Extensibility

- 新規プロバイダー追加: `LlmProvider` 実装を追加し、`createApp` で登録
- 設定ベースモデル追加: `ModelPreset` テーブルへのデータ追加
- プラグイン追加: `AppPlugin` 実装を `PluginRegistry` に登録
- 将来のマルチテナント: `tenantId` 列を主要テーブルへ配置済み

## Security

- OAuth2 コールバックを統合し JWT 発行
- RBAC (`admin`, `editor`, `viewer`)
- 構造化ログ + シークレットマスキング
- 統一エラーレスポンス

