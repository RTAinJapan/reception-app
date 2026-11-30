# 受付アプリ

RTA in Japan の入場受付アプリ。事前に送付した QR コードをカメラで読み取り、入場者を確認して受付を記録する。

ブラウザで動く PWA で、データの取得・受付の記録は [reception-server](https://github.com/RTAinJapan/reception-server) の API を使う。

## 構成

```
受付アプリ (このリポジトリ / 静的ファイル)
  │  GET  /visitor /badgeholder /accepted   入場者・受付済みの取得
  │  POST /accepted                         受付の記録
  ▼   (x-app-token: READ_TOKEN)
reception-server (Node版 または PHP版)
```

- 観客・名札持ちのデータ登録や、受付履歴の確認・削除は reception-server の管理画面（`/admin/`）で行う
- 受付アプリで使うトークンは reception-server の `READ_TOKEN`。`config.json` は誰でも取得できるため、`WRITE_TOKEN` は設定しないこと

## 画面

- **QRリーダー**: QR コードを読み取り、名前・区分・有効期限・受付済みかどうかを表示する。「受付」で記録する
  - 名札持ちを受付すると、同じ `identifier` を持つ他のデータ（役職違いなど）もまとめて受付する。観客は日ごとに受付が必要なため、読み取ったコードのみ受付する
- **入場者リスト**: 入場者と受付状況の一覧
- **設定**: テーマ、QR 読み取りの軽量モード（低スペック端末向け）、未送信の受付の再送

通信できない間に受付した分は端末に保存し（ローカルでは受付済みとして扱う）、通信が回復したときに自動で送信する。

## セットアップ

### 1. reception-server を用意する

reception-server の README に従ってサーバーを用意し、観客・名札持ちのデータを登録しておく。`READ_TOKEN` を控えておく。

受付アプリと reception-server が別のオリジンでも動く（reception-server の受付用 API は CORS を許可している）。

### 2. Discord アプリケーションを用意する

受付アプリは Discord でログインし、指定したサーバーに所属し、かつ指定したユーザーIDの人だけが使える。

1. [Discord Developer Portal](https://discord.com/developers/applications) でアプリケーションを作成する（reception-server の管理画面と同じアプリでもよい）
2. OAuth2 の Redirects に `https://<受付アプリの配置先>/login/discord/` を登録する（末尾の `/` まで含める）
3. Client ID を控える（Client Secret は使わない）

開発時など、ログインを省略する場合は `config.json` の `discord.enable` を `false` にする。

### 3. ビルドして配置する

```bash
npm ci
npm run build
```

`build/` の中身を Web サーバーの任意の場所に配置する。相対パスで動くので、サブディレクトリに置いてもよい。

GitHub Actions の CI でビルドした成果物（Artifacts の `build-<コミットID>`）をダウンロードして配置してもよい。成果物には `config.sample.json` も含まれている。

`public/config.json`（開発用の設定）があるとビルド時に `build/` へコピーされるため、本番用の `config.json` で上書きすること。

### 4. config.json を置く

`config.sample.json` をもとに `config.json` を作り、配置先の `index.html` と同じ場所に置く。

```json
{
  "api": {
    "visitor": "https://example.com/reception-server/index.php/visitor",
    "badgeholder": "https://example.com/reception-server/index.php/badgeholder",
    "accepted": "https://example.com/reception-server/index.php/accepted",
    "token": "reception-server の READ_TOKEN"
  },
  "discord": {
    "enable": true,
    "config": {
      "baseUrl": "https://discord.com/api/v10",
      "clientId": "Discord アプリケーションの Client ID",
      "redirectUrl": "https://example.com/reception/login/discord/",
      "scope": "identify guilds"
    },
    "guild": "Discord サーバーID",
    "users": ["受付アプリを使える Discord ユーザーID"]
  }
}
```

| キー | 内容 |
| --- | --- |
| `api.visitor` / `api.badgeholder` / `api.accepted` | reception-server の各 API の URL。PHP版で mod_rewrite が使える場合は `index.php/` を省略できる（`.../reception-server/visitor`） |
| `api.token` | reception-server の `READ_TOKEN`（`x-app-token` ヘッダで送る） |
| `discord.enable` | Discord ログインを使うか。`false` にするとログインせずに使える（開発用） |
| `discord.config.clientId` | Discord アプリケーションの Client ID |
| `discord.config.redirectUrl` | 手順2で登録したリダイレクト先。Discord に登録した値と完全に一致させる |
| `discord.config.scope` | `identify guilds`（ユーザー情報と所属サーバーの取得に使う） |
| `discord.config.baseUrl` | Discord API の URL。通常のログインでは使わない（`https://discord.com/api/v10` のままでよい。空の場合も v10 を使う） |
| `discord.guild` | 所属を必須とする Discord サーバー(ギルド)ID |
| `discord.users` | 受付アプリを使える Discord ユーザーIDの配列 |

`config.json` は `.gitignore` 済み。Service Worker のキャッシュ対象外で、起動のたびに読み込まれるため、変更はリロードで反映される。

## 開発

Node.js 26 以上が必要。

```bash
npm ci
npm run dev          # 開発サーバー (http://localhost:8080)。public/config.json を読む
npm run build        # build/ に出力
npm run preview      # ビルド結果の確認
npm run lint         # oxlint + prettier --check
npm run typecheck    # tsc --noEmit
npm run format       # prettier で整形
npm run smoke        # ビルド結果をヘッドレスブラウザで開き、起動時のクラッシュを検出 (要 npm run build)
```

`npm run smoke` は Playwright の Chromium を使う。初回は `npx playwright install chromium` を実行しておく。

開発時は `public/config.json` を置く。`.devcontainer/config.dev.json` がローカルの reception-server に接続し、Discord ログインを省略する設定の例になっている。

reception-server や DB を含めたローカル環境は devcontainer で立ち上げられる。詳しくは [.devcontainer/README.md](.devcontainer/README.md) を参照。
