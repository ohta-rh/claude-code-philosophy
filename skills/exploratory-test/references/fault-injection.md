# 障害注入 — 共有インフラを壊さずにやる

## 原則

並列テストでは、DB もオブジェクトストレージも**全テスターで共有**していることが多い。
`docker stop` で落とすと自分以外の 4〜5 体が巻き添えになり、その時間帯の計測値が
全部無効になる（実際に発生し、事故の周知と再計測が必要になった）。

**自分のアプリだけに効く遮断を使う。**

## TCP プロキシ方式

テスト対象のアプリを、実サービスではなく自前のプロキシに向けて起動する。
プロキシを止めれば、そのアプリにだけ障害が起きる。

```js
// proxy.mjs — listen:5566 → upstream:5555
import net from 'node:net'
const [listen, upTarget] = [5566, 5555]
let mode = 'pass'  // 'pass' | 'refuse' | 'slow' | 'cut'

const server = net.createServer((client) => {
  if (mode === 'refuse') return client.destroy()
  const upstream = net.connect(upTarget, '127.0.0.1')
  const pipe = () => { client.pipe(upstream); upstream.pipe(client) }
  if (mode === 'slow') setTimeout(pipe, 30_000); else pipe()
  if (mode === 'cut') setTimeout(() => { client.destroy(); upstream.destroy() }, 2_000)
  client.on('error', () => upstream.destroy())
  upstream.on('error', () => client.destroy())
})
server.listen(listen)
// mode は簡単な HTTP 制御面か、ファイル監視で切り替える
```

アプリの起動時に接続先を差し替える:

```
DATABASE_URL=postgresql://user:pass@localhost:5566/<db>            # DB
AZURE_STORAGE_CONNECTION_STRING=...;BlobEndpoint=http://127.0.0.1:10010/...  # ストレージ
```

これで次が再現できる: 接続拒否、接続はできるが応答しない（タイムアウト境界）、
転送途中の切断、遅延の注入。**共有コンテナは一度も止めない。**

## 外部 API（LLM 等）のモック

エンドポイントを環境変数で差し替えられるなら、自前のモックサーバーを立てる。

- **重要**: 全部を偽物にすると、検証したい経路に到達しないことがある。
  例えば「埋め込みは本物に通し、チャット補完だけ壊す」ようにパススルーを混ぜる。
  そうしないと検索がヒットせず、ストリーミングの障害を試せない。
- 用意するモード: 接続拒否 / 無応答 / 5xx 連発 / 不正な形式（HTML や壊れた JSON）/
  ストリーム途中切断 / 応答の必須フィールド欠落 / レート制限（`Retry-After` 付き）
- **前提づくりを先にやる**: 検索がヒットする状態（文書を投入済み）を作ってから
  障害を注入する。空の状態だと短絡して外部呼び出しに到達しない。

## プロセス異常

- `SIGTERM`（graceful かどうか）と `SIGKILL`（途中状態が残らないか）を分けて試す
- **実際にポートを持っているプロセスに送る**。パッケージマネージャのラッパー PID に
  送っても子プロセスは生き残る
- 再起動後に「処理中」のまま残る行がないか、DB を直接見て確認する

## 容量・メモリ

- 仕様上の上限ちょうどのファイルを投入し、RSS の推移を 2 秒間隔で記録する
- コンテナのメモリ上限を模して `--max-old-space-size` を絞った状態で再実行する。
  これをやらないと「本番で OOM する」ことに気づけない
- 一時領域の使用量も追う

## 事故が起きたときの手当て

1. 共有インフラを**すぐ復旧**させる（止めた本人でなくてもよい）
2. **発生時刻の区間を全テスターに周知**する
3. 各テスターにその区間の計測値を無効化させ、必要なら取り直させる
4. その区間に起票された「接続拒否」「500」系の issue を取り下げさせる
5. 台帳に記録する（後で「原因不明のクラッシュ」と混同しないため）
