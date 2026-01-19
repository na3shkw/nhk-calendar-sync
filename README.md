# NHK Calendar Sync

NHK番組情報を取得してGoogleカレンダーに自動で追加するGoogle Apps Script（GAS）アプリケーション

## 概要

このプロジェクトは、NHKの番組情報を定期的に取得し、Googleカレンダーに自動的にイベントとして追加するツールです。claspを使用してローカル環境でのGit管理・開発を行います。

## 環境要件

- [mise](https://mise.jdx.dev/) - Node.jsバージョン管理
- Node.js 22.22.0（miseで管理）
- npm（Node.jsに同梱）
- [clasp](https://github.com/google/clasp) - Google Apps Script CLI

## セットアップ

### 1. リポジトリのクローン

```bash
git clone <REPOSITORY_URL>
cd nhk-calendar-sync
```

### 2. Node.js環境のセットアップ

このプロジェクトではmiseを使用してNode.jsのバージョンを管理しています。

```bash
# Node.jsをインストール（.mise.tomlに基づく）
mise install

# バージョン確認
node --version  # v22.22.0
npm --version
```

### 3. 依存関係のインストール

```bash
# claspをローカルにインストール
npm install

# インストール確認
npx clasp --version
```

### 4. claspログイン

初回のみ、Googleアカウントでの認証が必要です。

```bash
npx clasp login
```

ブラウザが開き、OAuth認証フローが開始されます。認証を完了してください。

### 5. GASプロジェクトとの連携

既存のGASプロジェクトをクローンする場合：

```bash
npx clasp clone <YOUR_SCRIPT_ID>
```

スクリプトIDの取得方法：
1. [Google Apps Scriptエディタ](https://script.google.com/)を開く
2. 対象のプロジェクトを開く
3. 左サイドバーの「プロジェクトの設定」をクリック
4. 「スクリプトID」をコピー

**注意**: クローン後、GASファイルを`src/`ディレクトリに移動し、`.clasp.json`の`rootDir`を適切に設定してください。

## 開発ワークフロー

### ローカルからGASへのプッシュ

```bash
npm run push
# または
npx clasp push
```

### GASからローカルへのプル

```bash
npm run pull
# または
npx clasp pull
```

### GASエディタを開く

```bash
npm run open
# または
npx clasp open
```

### ログの確認

```bash
npm run logs
# または
npx clasp logs
```

### デプロイ

```bash
npm run deploy
# または
npx clasp deploy
```

## プロジェクト構造

```
.
├── .clasp.json         # clasp設定（Git管理外）
├── .gitignore          # Git除外ファイル設定
├── .mise.toml          # Node.jsバージョン管理設定
├── README.md           # このファイル
├── package.json        # npmプロジェクト設定
├── package-lock.json   # npm依存関係ロックファイル
├── node_modules/       # npm依存関係（Git管理外）
└── src/                # GASスクリプトファイル
    ├── appsscript.json # GASマニフェストファイル
    └── main.js         # メインスクリプト
```

## 注意事項

### 機密情報の管理

- `.clasp.json`にはスクリプトIDが含まれるため、`.gitignore`で除外しています
- `.clasprc.json`には認証情報が含まれるため、絶対にコミットしないでください
- APIキーなどの機密情報は、GASの「プロパティサービス」を使用して管理してください

### トリガー設定

GASで時間駆動トリガーを設定する場合：

1. GASエディタを開く（`npm run open`）
2. 左サイドバーの「トリガー」をクリック
3. 「トリガーを追加」をクリック
4. 実行する関数とトリガーの種類（時間主導型など）を設定

## トラブルシューティング

### claspコマンドが見つからない

依存関係がインストールされていない可能性があります。

```bash
npm install
```

### 認証エラー

claspの認証情報が古い可能性があります。再度ログインしてください。

```bash
npx clasp logout
npx clasp login
```

## ライセンス

ISC

## 参考リンク

- [clasp公式ドキュメント](https://github.com/google/clasp)
- [Google Apps Script公式ドキュメント](https://developers.google.com/apps-script)
- [mise公式ドキュメント](https://mise.jdx.dev/)
