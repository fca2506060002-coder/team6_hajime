# AGENTS.md — チームhajime 開発の約束事

このファイルは、イベント・模擬店運営タスク管理サイトの開発で、AIと開発メンバー全員が守る約束事をまとめたものです。作業前に必ず読み、ID・クラス名・データ項目はここに載っているものだけを使ってください。新しい名前が必要になったら、勝手に作らずPO（上田）に確認して、このファイルに追記してから使ってください。

## プロジェクト構成

- ファイルは3分割：`index.html`（構造）、`style.css`（見た目）、`script.js`（データと処理）
- TailwindなどのCDNフレームワークは使わない（素のCSSで書く）
- データの保存先はブラウザの localStorage のみ。サーバー・ログイン機能は作らない
- タスク一覧のHTMLは script.js がデータから生成する（index.html にカードを直書きしない）

## データ項目（タスクオブジェクト）

```js
{
  id:        string,  // 作成時のタイムスタンプ文字列
  title:     string,  // 必須
  assignee:  string,  // STAFF_LIST のいずれか。未定は文字列 '未定'
  deadline:  string,  // 'YYYY-MM-DDTHH:mm'（datetime-local の値そのまま）
  status:    string,  // '未着手' | '進行中' | '完了' の3値のみ
  priority:  number | null,  // 小さいほど優先度が高い。未設定は null
  urgent:    boolean, // 急ぎフラグ
  createdAt: string,  // ISO文字列
  updatedAt: string   // ISO文字列
}
```

- 保存先：localStorage、キー名は `'event_tasks'` 固定（変更禁止）
- 担当者の正は `STAFF_LIST = ['未定', '上田', '髙野', '長友', '高木']`
- 操作ユーザーの `<option>` の value は担当者名と完全一致させる（ズレると「自分の担当分」が壊れる）

## ID一覧

| ID | 用途 | 登場PB |
|---|---|---|
| current-user | 操作ユーザーセレクト | PB2（実装済） |
| btn-new | 新規登録ボタン | PB1（実装済） |
| tab-all / tab-mine | 一覧タブ | PB2（実装済） |
| task-count | 表示件数 | PB2（実装済） |
| task-list | 一覧の表示エリア | PB2（実装済） |
| modal-container | モーダルの置き場所 | PB1（実装済） |
| task-form | 登録／編集フォーム | PB1（実装済） |
| f-title / f-assignee / f-deadline | フォーム入力欄 | PB1（実装済） |
| btn-cancel | モーダルのキャンセル | PB1（実装済） |
| f-priority | 優先順位の数値入力 | PB6 |
| f-urgent | 急ぎチェックボックス | PB8 |
| progress-view | 進捗ビューのエリア | PB5 |
| progress-rate | 完了率の数値表示 | PB5 |
| progress-bar-inner | 進捗バーの中身（幅％で完了率） | PB5 |
| overdue-count | 遅れ件数の表示 | PB5 |
| unassigned-count | 未定件数の表示 | PB5 |
| notify-badge | 急ぎ通知の未読バッジ | PB9 |
| notify-list | 通知一覧のエリア | PB9 |
| workload-view | 担当者別負荷の表示エリア | PB10 |

## クラス名一覧

| クラス | 用途 | 登場PB |
|---|---|---|
| header / header__title / header__actions / header__label | ヘッダー | 実装済 |
| select / input / btn / btn-primary | フォーム部品 | 実装済 |
| main / toolbar / tabs / tab / is-active / task-count | 一覧まわり | 実装済 |
| task-list / task-card / task-title / task-meta | タスクカード | 実装済 |
| badge / badge--doing / badge--done | 状態バッジ（進行中／完了） | 実装済 |
| modal-overlay / modal / modal__title / form-group / form-actions / required / empty | モーダル・空表示 | 実装済 |
| is-due-soon | 期限接近カード（警告） | PB4 |
| is-overdue | 期限超過カード | PB4 |
| is-unassigned | 担当者未定カード | PB7 |
| is-urgent | 急ぎカード | PB8 |
| status-select | カード内の状態変更セレクト | PB3 |
| btn-edit | カード内の編集ボタン | PB11 |
| progress-bar / progress-bar__inner / stat | 進捗ビュー | PB5 |
| notify-item | 通知1件 | PB9 |
| workload-row / workload-bar / workload-bar__inner | 負荷表示 | PB10 |

命名ルール：状態を表すクラスは `is-` 始まり、部品のバリエーションは `--` でつなぐ。

## その他の約束

- カード内の要素からタスクを特定するときは `data-id` 属性にタスクIDを入れる（PB3・PB11共通）
- 期限超過の定義：「期限 < 現在時刻 かつ 状態が『完了』でない」もの（PB4・PB5・PB10で共用）
- 期限接近の定義：「現在時刻 ≦ 期限 ≦ 24時間後 かつ 状態が『完了』でない」もの（PB4。24時間は仮の値で、チームで最終決定する）
- 表示の更新は必ず `render()` を通す。直接DOMを書き換えて済ませない
- 状態の見た目はCSSクラスで切り替える（判定ロジックはJS、色はCSS）
