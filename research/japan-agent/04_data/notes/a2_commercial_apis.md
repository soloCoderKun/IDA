# 日本の民間・商業サービスの開発者 API：ファクトチェック（A2）

查询日：2026-12-04（文中「查询 2026-12-04」と書いたものはすべてこの日に調べたもの）

## 0. 方法と制約（必ず先に読むこと）

- **原文は 1 件も開けていない**：このセッションでは WebFetch がネットワーク許可リストで止められ、次のホストはすべて名前解決に失敗した：webservice.rakuten.co.jp、developer.yahoo.co.jp、developers.google.com、qiita.com、rakuten-webservice.tumblr.com、www.issoh.co.jp。そのため**以下の事実はすべて「仅搜索摘录」**（WebSearch が返した要約・抜粋だけで、原文本体は読んでいない）。
- **WebSearch の上限に途中で達した**：セッション全体で共有する 200 回の上限に途中で達した。Yahoo!ショッピング API の具体的な制限値と YOLP の現状は、追加の検索ができていない。
- 表記のルール：**【事実·摘录】** は検索抜粋に書かれていた内容。**【推断】** は私の推測。**【未核实】** は調べたが見つからなかったもの。**【既有知识·未核实】** は訓練データにある知識で、今回は裏付けを取れていないもの。
- 利用規約の条項単位の要点（キャッシュ期限、再配布禁止、クレジット表示、scraping 禁止、AI/LLM 条項）は、規約原文を読めなかったため**ほぼ全項目が【未核实】**。追加調査するときは、ここを一番に優先すること。

---

## 1. EC・商品・グルメ

### 1.1 楽天ウェブサービス（楽天市場商品検索 / 楽天トラベル / 楽天ブックスなど）
- 提供方：楽天グループ。ドキュメント：https://webservice.rakuten.co.jp/ （開けず）
- **【事实·摘录】新 API 基盤への全面移行（2026 年）**：2026-02-10 前後に、ドメイン・認証方式・必須ヘッダーが一新された。新方式では、アプリを登録し直して取得する `applicationId` と `accessKey` の**両方が必須**で、旧キーは使えない。**Referer ヘッダーも必須**（ない場合は `HTTP_REFERRER_MISSING` エラー）。許可する Web サイトまたは IP アドレスの設定も加わった。市場商品検索のパスは `/services/api/` → `/ichibams/api/` に変わったとされる。出典はいずれも第三者記事：https://qiita.com/StreamSolty/items/2a2a203cbc37fefdc115 、https://miscnote.com/blog/20260217-entry-01/ 、https://ai-fukugyo-hack.com/rakuten-api-2026-migration/ （查询 2026-12-04，仅搜索摘录）
- **【事实·摘录】旧版の廃止**：公式ブログ（Tumblr）に「【お知らせ】02/09 楽天市場APIの旧バージョンが廃止のお知らせ」がある。旧版の停止日を 2026-05-13 とする記事と 2026-05-14 とする記事があり、食い違っている。https://rakuten-webservice.tumblr.com/post/808041857806483456/ （查询 2026-12-04，仅搜索摘录）
- **【事实·摘录】** 公式ブログの 2026-04-10 告知：楽天市場系 API の「タグ」を廃止して「属性」を導入し、それに伴いエンドポイントを移行する。https://www.tumblr.com/rakuten-webservice/813488760294670336/ （仅搜索摘录）
- **【事实·摘录】** 公式ブログの 2026-07-21 告知：楽天トラベル系 API の新バージョンを公開。**旧バージョンは 2027-01-18 に廃止**予定。https://rakuten-webservice.tumblr.com/post/822725565965647872/ （仅搜索摘录）
- 公式ドキュメントの記述ミスについて：「Authorization: Bearer と書かれているのは誤りで、正しくは accessKey ヘッダー。楽天サポートに確認した」という第三者の報告がある（仅搜索摘录，第三者，【未核实】）。
- 「`openapi.rakuten.co.jp`」というドメイン名：**【未核实】**。新しいドメインがあることは確認できたが、名前そのものは原文で確かめられていない。
- 利用条件：楽天会員であれば無料でアプリ登録して使える（【事实·摘录】、第三者記事）。
- 規約の要点（商用利用、アフィリエイトの位置づけ、キャッシュ、クレジット表示、scraping、AI）：**【未核实】**（規約ページが開けず、検索でも見つからなかった）。【既有知识·未核实】旧規約にはクレジット表示の義務と、楽天アフィリエイトとの組み合わせを前提とした作りがあった。
- 限流：**【未核实】**（「1 秒 1 回」は検索結果では裏付けが取れなかった）。
- 官方 MCP：**【未核实·未发现】**。楽天の公式発表は見つからず、あるのは第三者の MCP だけ（合同会社 N-3 の「楽天リモート MCP サーバー」https://www.commercepick.com/?p=86846 、個人開発の rakuten-mcp https://glama.ai/mcp/servers/ixowxm1hjk など）。
- 関連：楽天トラベルの自社 AI エージェント「楽天トラベル AI ホテル探索」は 2025-09-22 に開始し、2026-04-30 に予約機能を追加して「Rakuten AI」に名称変更した。https://netshop.impress.co.jp/n/2026/05/07/16020 （仅搜索摘录）。ChatGPT や MCP との連携は**未发现**。【推断】楽天は外部 AI プラットフォームに出ていくより、自社の AI で完結させる方針に見える（報道の分析も同じ趣旨）。

### 1.2 Yahoo!ショッピング 商品検索 API（v3）／ LINEヤフー デベロッパーネットワーク
- ドキュメント：https://developer.yahoo.co.jp/webapi/shopping/v3/itemsearch.html （開けず）
- **【事实·摘录】** v3 のページはまだ公開されていて、変更履歴には **2026 年 2 月**の更新もある。2025-02-21 の変更はレスポンス項目 1 件の削除で、廃止の話は出ていない。2022-05-20 に「利用制限」の内容を更新している。キーワード・JAN・カテゴリ・ブランド・ストア ID で検索できる。（查询 2026-12-04，仅搜索摘录）
- 具体的な限流値、クレジット表示、規約：**【未核实】**（検索の上限に達して追加調査できなかった）。【既有知识·未核实】Client ID（アプリケーション ID）の登録が必要で、クレジット表示が義務。限流はおおむね「1 アプリ ID あたり 1 秒 1 回程度」。
- **YOLP（地図 API）**：【事实·摘录】2020-02-04 の告知で「2020-10-31 に YOLP の一部 Web API・SDK の提供を終了」と案内された（一部の終了で、全面終了ではない）。https://map.yahoo.co.jp/blog/2020/02/ 。現行の「LINEヤフー地図ガイドライン」には「YOLP APIを使用する場合を除き」という文言が残っている。https://map.yahoo.co.jp/promo/lymap_guideline.html 。**2025〜2026 年に全面終了したかどうかは【未核实】**。
- **LINEヤフーの MCP**：【事实·摘录】法人向け AI エージェント「Agent i Biz」のプレスリリースに「MCP を通じて導入企業の AI エージェントや社内システムと接続できる環境を**順次整備予定**」とある（計画段階）。https://www.lycorp.co.jp/ja/news/release/020930/ 。LINE Bot MCP Server は 2.1 節を参照。

### 1.3 リクルート Webサービス
- **ホットペッパーグルメ API**：エンドポイントは `https://webservice.recruit.co.jp/hotpepper/gourmet/v1/`（`key` パラメータで認証、JSON/XML。第三者記事 https://qiita.com/lamela/items/a56b5eeed3238f4b950b ，仅搜索摘录）。現在も新規登録を受け付けているか、規約（クレジット「Powered by ホットペッパー Webサービス」の義務、商用利用など）、限流：**【未核实】**（公式ページが検索結果に出てこなかった）。停止したという情報は**見つからなかった**。
- **ホットペッパービューティー API**：現状は**【未核实】**（関連する結果が出てこなかった）。
- **じゃらん Web サービス**：【事实·摘录】**2020-02-25 にアカウントの新規受付を終了**（大学の解説ページと teratail の引用。公式ページには「2020年2月以降の新規登録の受付を終了しました」とあるとされる）。2026 年の個人ブログに「新規 API 発行の停止が 6 年継続中」と書かれている。https://www.mlab.im.dendai.ac.jp/~yamada/ir/WebService/ 、https://teratail.com/questions/285317 、https://note.com/zephel01/n/n1cb3a700d687 （仅搜索摘录）。既存キーが今も使えるかは【未核实】。

### 1.4 ぐるなび Web Service
- **【事实·摘录】無料 API は 2021-06-30 で終了**し、今は法人向けの**有料 API（問い合わせ制）**だけになった。公式トップ https://api.gnavi.co.jp/api/ 、公式 FAQ https://corporate.gnavi.co.jp/faq/profile/ （仅搜索摘录）。依頼文にあった「2023 年前後」は誤りで、**正しくは 2021 年 6 月**。
- 規約：https://api.gnavi.co.jp/api/agreement/ 。「当社は独自の判断でいつでもライセンスを消滅させることができる」「アクセス回数などの制限を設けることができる」（摘录）。無料だった時期も商用利用は禁止されていた、という第三者の解説がある（https://boccitabi.com/gurunabiapi-syoyo/ ）。
- 有料 API の価格：**【未核实】**（非公開・問い合わせ制）。
- サイト名は 2023-10-02 に「楽天ぐるなび」に変わった（API とは関係ない）。

### 1.5 食べログ（カカクコム）
- 公開 API：**見つからなかった**（【推断】一般向けの開発者 API はない。「Tabelog API」を名乗る宣伝記事は根拠が示されておらず、信用できない）。
- 規約：https://tabelog.com/help/rules/ 。scraping・AI に関する条文は抜粋に出てこず、**【未核实】**。
- AI 連携の経緯：【事实·摘录】2023-05 に ChatGPT プラグインを提供（ネット予約できる店の空席検索）。https://corporate.kakaku.com/wordpress/wp-content/uploads/2023/05/20230508.pdf 。2023-07 に、ChatGPT API を使ったアプリ内「AI チャット（β）」を開始。現在の ChatGPT Apps に対応しているかは**【未核实】**（プラグイン制度自体はもう終わっている【既有知识】）。

### 1.6 Amazon PA-API（日本）→ Creators API
- **【事实·摘录】PA-API 5.0 は非推奨になり、Creators API に置き換えられた**。PA-API 5 を呼び続けると **HTTP 403** が返る。Creators API は **OAuth 2.0**（Credential ID / Secret）を使い、旧 AWS SigV4 のキーは使えないので、登録し直す必要がある。パラメータは camelCase に変わった。https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation 、https://affiliate-program.amazon.com/creatorsapi/docs/en-us/migrating-to-creatorsapi-from-paapi （仅搜索摘录）
- 日本向けの入口：https://affiliate.amazon.co.jp/creatorsapi （アソシエイト登録 → Creators API 登録の流れ）。
- 日付は資料ごとに食い違っている：2026-01-31（日本のブログや Qiita が引用する Associates の通知。対象は「PA-API Offers v1」とも）、2026-04-30、2026-05-15（Amazon の英語ページ）。どの日付であれ、**今日の時点ではすべて過ぎている**。
- 利用資格「過去 30 日に 10 件以上の売上」：二次情報で**【未核实】**。
- 【推断】日本でも PA-API 5 はすでに使えなくなっていると見るのが妥当。

### 1.7 メルカリ
- 一般の C2C 向け公開 API：**見つからなかった**（【推断】ない）。
- **Mercari Shops API**：【事实·摘录】GraphQL。本番とサンドボックスがあり、店舗の管理画面で発行する個人用アクセストークンで認証する。カート機能の導入に伴う破壊的変更と、取引メッセージ API の廃止が予告されている。https://api.mercari-shops.com/docs/index.html （仅搜索摘录）
- **官方 MCP / ChatGPT**：【事实·摘录】**「Mercari MCP」を 2026 年 1 月に公開**。**2026-06-23 に Apps in ChatGPT で公式アプリを提供開始**（商品検索・出品下書き・価格の目安）。公式プレスリリース：https://prtimes.jp/main/html/rd/p/000000550.000026386.html 、報道 https://netshop.impress.co.jp/n/2026/06/24/16294 。ChatGPT 以外の AI にも広げると表明している。

### 1.8 BASE / STORES / カラーミーショップ / Shopify
- **BASE API**（https://developers.thebase.in/ ）：2014-10 に公開。新規申請の状況・規約・MCP：**【未核实】**。2026-10-21 の緊急メンテナンスで BASE API も一時停止した（https://rocket-boys.co.jp/security-measures-lab/base_emergency_database_maintenance_2026102/ ，仅搜索摘录）。
- **STORES API**：【事实·摘录】注文情報を取得する API。申請フォームから申し込み、**STORES スタンダードプランの契約が必要**。https://ecnomikata.com/ecnews/32464/ （日付は古い可能性がある）。料金と MCP は【未核实】。
- **カラーミーショップ API**：OAuth。アプリストア API がある（摘录）。公式 MCP は**見つからなかった**（第三者の AnythingMCP だけ）。
- **Shopify**：【事实·摘录】旧 Storefront MCP（`{shop}/api/mcp`）の catalog/cart ツールは削除され、Google と共同開発した **UCP（Universal Commerce Protocol）**と Global/Storefront Catalog に移った。https://shopify.dev/docs/agents/catalog 、https://shopify.dev/docs/ucp 。日本語の Agentic Storefronts ページ https://www.shopify.com/jp/agentic-storefronts では ChatGPT・Gemini などへの掲載をうたっている。ChatGPT チャネルは「米国の購入者に販売するマーチャント」が対象とされている（摘录）。日本の購入者向けに使えるかは【未核实】。

---

## 2. メッセージ・決済

### 2.1 LINE Messaging API / LINE ミニアプリ / LINE Bot MCP Server
- **官方 MCP**：【事实·摘录】**LINE Bot MCP Server は 2025-04-14 に公式リリース**（LINE Developers ニュース。Classmethod の記事が引用）。https://github.com/line/line-bot-mcp-server 、https://dev.classmethod.jp/articles/line-bot-mcp-server/ 。README ではまだ「preview / experimental」扱い。CHANNEL_ACCESS_TOKEN が必要。ツールは push/broadcast/profile/quota など。
- 料金：コミュニケーションプラン（無料）、ライト、スタンダードの 3 段階（https://www.lycbiz.com/jp/service/line-official-account/plan ，摘录）。具体的な金額と通数は**【未核实】**。【既有知识·未核实】2023-06 の改定以降は、無料 200 通／ライト 5,000 円・5,000 通／スタンダード 15,000 円・30,000 通。
- 規約の AI 条項：Messaging API の開発者規約に生成 AI を禁止する明文があるかは**【未核实】**（見つかったのは LINEヤフー広告の生成 AI サービス規約で、Messaging API とは別物）。
- LINE ミニアプリ：【事实·摘录】2024-11-28 から、審査なしで「未認証ミニアプリ」として公開できるようになった。認証済みの限定機能（サービスメッセージなど）を使うには審査が必要（1〜2 週間）。2025-07-09 から、Apple Developer Program の情報入力は不要になった。https://developers.line.biz/ja/docs/line-mini-app/service/update-service/ 、https://www.lycbiz.com/jp/column/line-mini-app/service-information/mini_update_202510/ 。2026-07-27 に「LINEアプリ内課金利用規約（ミニアプリ提供者向け）」が改定された（https://developers.line.biz/ja/news/1/ ）。AI 条項は【未核实】。

### 2.2 Chatwork API
- 【事实·摘录】APIトークン（`x-chatworktoken`）を使う。限流は **全体で 5 分あたり 300 回、メッセージとタスクの投稿はルームごとに 10 秒あたり 10 回**、超えると 429（Zapier のヘルプなどの二次情報）。どのプランで使えるかは【未核实】。
- **官方 MCP**：【事实·摘录】npm `@chatwork/mcp-server`（0.0.5-alpha）。https://socket.dev/npm/package/@chatwork/mcp-server 。公式発表の日付は【未核实】。

### 2.3 PayPay for Developers
- 【事实·摘录】API（OPA）を使うには **PayPay 加盟店としての登録と審査**（情報収集 → 手動検証 → 契約確認 → クレデンシャル発行）が前提。PayPay に直接申し込むか、決済代行を経由する。https://paypay.ne.jp/store-online/ 、https://www.paypay.ne.jp/opa/doc/jp/v1.0/webcashier 。SDK は無料で、手数料は決済ごとのみ。「物販 3.8%／デジタル 10%」と書かれていたが、**古い数字の可能性が高い【未核实】**。個人と法人で条件がどう違うかは【未核实】。

---

## 3. 交通・地図・物流

### 3.1 NAVITIME API（ナビタイムジャパン）
- 【事实·摘录】「法人向け地図・ルート検索 API『NAVITIME API』」。2026-05 に拠点間コスト算出 API、2026-11-16 に Inbound Data API を新しく提供。https://www.lnews.jp/2026/05/s0515505.html 、https://www.travelvoice.jp/20261116-160861 。料金は問い合わせ制（摘录）。
- RapidAPI：NAVITIME Route (totalnavi) が掲載されている https://rapidapi.com/navitimejapan-navitimejapan/api/navitime-route-totalnavi 。**プランの価格は【未核实】**（ページを開けなかった）。
- 官方 MCP：**見つからなかった**。

### 3.2 駅すぱあと API（ヴァル研究所）
- 【事实·摘录】2024-02-22 に「駅すぱあとWebサービス」から「駅すぱあと API」に名称変更。フリープランも利用申請が必要（https://www.bcnretail.com/market/detail/20240226_404198.html ）。
- フリープラン／スタンダードプランの価格：**【未核实】**（第三者サイトは「要問合せ」としている）。
- **官方 MCP**：【事实·摘录】**「駅すぱあと API MCPサーバー」は 2026-01-15 に正式リリース**（経路探索・運賃）。**2026-03-26 にダイヤ探索**、**2026-09-03 に範囲探索**を追加。紹介ページ https://api-info.ekispert.com/mcp/ 。報道 https://www.bcnretail.com/news/detail/20260116_590264.html 、https://www.bcnretail.com/market/detail/20260327_612856.html 、https://www.bcnretail.com/news/detail/20260907_658814.html （仅搜索摘录）。

### 3.3 ジョルダン 乗換案内 Biz API
- 【事实·摘录】法人向けで、個別契約によりアクセスキーを発行する（https://biz.jorudan.co.jp/file/norikae_openAPI.pdf ）。2016 年のゼンリン連携時の参考価格は初期 40 万円＋月 5 万円＋従量（古い、他社経由の価格）。現行の価格と MCP：**【未核实】**。

### 3.4 Google Maps Platform（日本でも同じ）
- 【事实·摘录】**2025-03-01**：毎月 200 ドルのクレジットを廃止し、**SKU ごとの無料枠**に切り替えた（Essentials 10,000／Pro 5,000／Enterprise 1,000 件/月、Map Tiles は 100,000）。ボリュームディスカウントを拡大し、一部サービスは Legacy に移った。https://developers.google.com/maps/billing-and-pricing/march-2025?hl=ja 、FAQ https://developers.google.com/maps/billing-and-pricing/faq （仅搜索摘录）
- **MCP**：【事实·摘录】Code Assist toolkit（実験版の MCP。開発ドキュメントを grounding する）と、**Maps Grounding Lite**（places/weather/routes の MCP。いまは「Maps Experience agent tools」の Essentials SKU に名前が変わり、Pro SKU もある）。https://developers.google.com/maps/ai/grounding-lite 、https://developers.google.com/maps/ai/mcp 。公開日は【未核实】。

### 3.5 ゼンリン（ZENRIN Maps API）／ゼンリンデータコム（いつもNAVI API）
- 【事实·摘录】ZENRIN Maps API は法人向け。お試し ID で 2 か月の無料トライアル（機能によっては 1 か月）があり、フリーメールでは申し込めない。初期 36 万円＋月 6 万円〜という数字は第三者の記事によるもので、**【未核实】**。いつもNAVI API は従量課金で、価格は問い合わせ制。MCP は**見つからなかった**。出典：https://www.issoh.co.jp/tech/details/5283/ （第三者）、https://www.shopowner-support.net/?p=138643

### 3.6 日本郵便
- **郵便番号・デジタルアドレス API**：【事实·摘录】**2025-05-26 に提供開始、無料**。https://www.post.japanpost.jp/notification/pressrelease/2025/00_honsha/0526_02_01.pdf 。**2026-03-19 に ver2.0**（ビジネスデジタルアドレス。社名・電話番号・法人番号などを返す）。新規は「郵便番号・デジタルアドレス for Biz」として登録する。https://www.post.japanpost.jp/notification/pressrelease/2026/00_honsha/0319_02_01.pdf 、https://www.post.japanpost.jp/question/813.html 。規約の詳細と限流は【未核实】。
- **追跡 API**：一般向けの公開追跡 API は**見つからなかった**。「追跡データ提供」のページはある（https://www.post.japanpost.jp/tsuiseki/tuiseki_teikyo.html 。提供方法の詳細は【未核实】）。2026-07-01 に「出荷データらくらく連携ツール」が始まったが、これは出荷用で、追跡用ではない。

### 3.7 ヤマト運輸
- 【事实·摘录】**B2クラウド API（2024-06 公開）**：法人向けで、送り状の発行に使う。https://www.watch.impress.co.jp/docs/news/1599549.html 。**配送連携 API（2017-12〜）**：送り状発行、集荷予約、**配送ステータスの取得**ができる。事業者との連携が前提（2023 年にクール便が対象に加わった）。https://www.logi-today.com/618196 。一般の開発者向けに公開された追跡 API は**見つからなかった**。申し込み条件は【未核实】。

### 3.8 佐川急便
- 【事实·摘录】送り状発行 API（送り状マルチ API）：API の利用申請、APIオプションの契約、お客様コード（スマートクラブ）が必要。https://www.commercepick.com/?p=85949 。追跡 API は**見つからなかった**。

---

## 4. 業務 SaaS

### 4.1 freee API
- 【事实·摘录】Public API。会計・人事労務・請求書・工数管理は全プラン、freee 販売はスタンダード以上で使える。https://support.freee.co.jp/hc/ja/articles/115000143186 。審査・限流・個別規約：**【未核实】**。
- **官方 MCP**：【事实·摘录】**freee-mcp は 2026-03-02 に OSS として公式公開**（約 270 本の API をツール化。github.com/freee/freee-mcp、npm）。https://gihyo.jp/article/2026/03/freee-mcp 、https://cloud.watch.impress.co.jp/docs/news/2089813.html 。その後、業務委託管理・サーベイ・IT 管理・申告 法人税・固定資産にも対応を広げた（報道）。**リモート MCP `https://mcp.freee.co.jp/mcp`** を Claude のカスタムコネクタに設定する手順が freee サポートページにある（https://support.freee.co.jp/hc/ja/articles/56390747520537 ）。**Claude のコネクタディレクトリにも掲載**されている：https://claude.com/connectors/freee （仅搜索摘录）。

### 4.2 マネーフォワード クラウド API
- 【事实·摘录】**2026-03-26 に「クラウド会計 API」と「クラウド会計 MCPサーバー」の提供を開始**。追加料金はなく、アプリポータルの利用開始が必要。https://biz.moneyforward.com/support/account/news/new-feature/20260326.html 、https://biz.moneyforward.com/accounting/smb/function/mcp/
- 規約：**API 利用規約は 2026-11-02 に改定**（データ提供元から受け取る会員情報の扱い。第 1 条と第 10 条）。https://biz.moneyforward.com/support/wp-content/uploads/2026/10/apikiyaku_20261102.pdf 。MCP 向けの規定 https://biz.moneyforward.com/agreement/mcp では、AI ツールを利用者の自己責任で選んで運用すること、AI の誤動作や情報漏えいのリスクを理解したうえで使うことを求めている（摘录）。

### 4.3 kintone REST API（サイボウズ）
- 【事实·摘录】同時リクエストは **1 ドメインあたり 100 件まで**（https://cybozu.dev/ja/kintone/tips/best-practices/performance-of-kintone-vol2/ ）。1 日のリクエスト数はアプリごとに数え、超えると警告メールが届く。「スタンダードで 1 アプリ 10,000 件」は二次情報で、【未核实】。
- **官方 MCP**：【事实·摘录】公式のローカル MCP サーバー（OSS、Apache-2.0、github.com/kintone/mcp-server）。リリースは **2025-08-28** とされる（非公式サーバー作者の告知による）。https://cybozu.dev/ja/kintone/ai/kintone-mcp-server/ 。リモート版があるかは【未核实】。

### 4.4 SmartHR API
- 限流「トークンごとに 10 回/秒・5,000 回/時」は第三者の情報で、**【未核实】**。プランごとに使えるかどうかも【未核实】。
- 官方 MCP：**見つからなかった**（第三者の Composio、mcp.so、AnythingMCP だけ）。

### 4.5 Sansan
- 【事实·摘录】**Sansan MCPサーバーは 2025-11-21 に発表**（「Sansan AIエージェント」と同時。トライアルは 11-10 から）。Copilot・Claude などとつなげる。https://webtan.impress.co.jp/n/2025/11/25/51730 、https://news.mynavi.jp/techplus/article/20251121-3698334/ 。**Contract One の MCP サーバー**は 2026-04 前後（https://prtimes.jp/main/html/rd/p/000000821.000049627.html ）。

---

## 5. 予約系

| サービス | 公開 API | 根拠（仅搜索摘录，查询 2026-12-04） |
|---|---|---|
| TableCheck | **パートナー限定**（承認後にキーを発行。Availability/Booking/CRM など）。出典が第三者ディレクトリのため【未核实】 | https://apis.io/providers/tablecheck/ ；IVRy 連携（2025-07-24）https://www.tablecheck.com/ja/join/about-us/press/2025/20250724_ivry_integration/ ；公式 MCP は見つからず |
| トレタ | 公開 API は見つからず。提携先との個別 API 連携（Payn 2026-03-23、ビズイートなど） | https://voix.jp/credit-cards/toreta-payn-api-integration/ |
| Airリザーブ / Airレジ | Airリザーブは公開 API なし（第三者の解説）。Airレジは会計ソフトとの提携連携 | https://www.issoh.co.jp/column/details/20337/ |
| RESERVA | **予約情報 API・顧客情報 API**（参照のみ）を業態ごとに順次リリース。スイートプラン限定とされる（第三者情報） | https://prtimes.jp/main/html/rd/p/000000313.000049555.html |
| hacomono | 公開 API は**見つからず【未核实】** | — |
| EPARK | 公開 API は見つからず。提携先ごとの個別連携（TOYOTA Wallet、d払い など） | https://paymentnavi.com/?p=106952 |
| OpenTable（日本） | **【未核实】** | — |
| 一休 | 第三者向け予約 API は見つからず（逆に Expedia Rapid API を使って海外ホテルを販売している） | https://www.travelvoice.jp/20240327-155332 |
| じゃらん | 2020-02 から新規受付を停止（1.3 節） | 同上 |
| 楽天トラベル | 検索系の API はある（新版、旧版は 2027-01-18 に廃止）。**予約 API を第三者に公開しているという情報はない** | 1.1 節 |

【推断】日本の予約系は総じて「提携先との個別連携」が中心で、自由に使える一般公開の予約 API はほとんどない。AI エージェントから予約するには、各社との事業提携が前提になる。

---

## 6. 不動産

- **SUUMO**：公開 API は**ない**（scraping 業者の説明。【推断】と照らしても妥当）。規約の scraping 条項は**【未核实】**（PyPI の scraper の説明に「リクルートの許可がない商用利用は禁止」と書かれていた。https://pypi.org/project/suumo-scraping/ ）。
- **LIFULL HOME'S**：規約 https://www.homes.co.jp/kiyaku/ 。API とクローリングの条項は**【未核实】**。研究用データセットは NII 経由で提供されている（https://www.nii.ac.jp/dsc/idr/lifull/documents/notice.pdf ）。
- **at home**：**【未核实】**（検索の上限）。

---

## 7. 官方 MCP / AI プラットフォーム連携一覧（2026-12-04 時点、仅搜索摘录）

| 企業 | 形態 | 日付 | URL |
|---|---|---|---|
| LINEヤフー（LINE） | LINE Bot MCP Server（OSS、preview） | 2025-04-14 | https://github.com/line/line-bot-mcp-server |
| サイボウズ | kintone 公式ローカル MCP（OSS） | 2025-08-28（二次情報） | https://cybozu.dev/ja/kintone/ai/kintone-mcp-server/ |
| Sansan | Sansan MCPサーバー | 2025-11-21 | https://webtan.impress.co.jp/n/2025/11/25/51730 |
| ヴァル研究所 | 駅すぱあと API MCPサーバー | 2026-01-15（03-26、09-03 に機能追加） | https://api-info.ekispert.com/mcp/ |
| メルカリ | Mercari MCP → Apps in ChatGPT 公式アプリ | 2026-01 / 2026-06-23 | https://prtimes.jp/main/html/rd/p/000000550.000026386.html |
| freee | freee-mcp（OSS）＋リモート MCP＋Claude コネクタ掲載 | 2026-03-02 | https://gihyo.jp/article/2026/03/freee-mcp ；https://claude.com/connectors/freee |
| マネーフォワード | クラウド会計 MCPサーバー | 2026-03-26 | https://biz.moneyforward.com/support/account/news/new-feature/20260326.html |
| Sansan（Contract One） | MCP サーバー機能 | 2026-04 前後 | https://prtimes.jp/main/html/rd/p/000000821.000049627.html |
| Chatwork | `@chatwork/mcp-server`（alpha） | 日付【未核实】 | https://socket.dev/npm/package/@chatwork/mcp-server |
| Google（Maps） | Grounding Lite / Code Assist MCP | 日付【未核实】 | https://developers.google.com/maps/ai/grounding-lite |
| Shopify | Catalog MCP / UCP（旧 Storefront MCP は廃止） | 日付【未核实】 | https://shopify.dev/docs/agents/catalog |
| LINEヤフー（Agent i Biz） | MCP 接続を「順次整備予定」 | 計画段階 | https://www.lycorp.co.jp/ja/news/release/020930/ |
| 楽天、SmartHR、NAVITIME、ゼンリン、ジョルダン、食べログ、TableCheck、トレタ、BASE、STORES、カラーミー | **官方 MCP は見つからず**（第三者製のみ、またはなし） | — | — |

Gemini との連携を発表した日本企業：**【未核实】**（検索で見つからなかった）。

---

## 8. 未核实一覧（追加調査の優先順位）
1. 楽天・Yahoo!・リクルート（ホットペッパー）の**規約原文**：キャッシュ期限、クレジット表示、商用・アフィリエイトの条件、scraping 禁止、AI/第三者提供の条項。
2. Yahoo!ショッピング v3 の限流値。YOLP が 2025〜2026 年に全面終了したかどうか。
3. 駅すぱあと API、NAVITIME（RapidAPI）、ZENRIN の**正式価格**。
4. LINE Messaging API の規約の AI 条項と現行料金。
5. ホットペッパーグルメ / ビューティー API の現状、at home、OpenTable 日本、hacomono。
6. 依頼にあった「openapi.rakuten.co.jp」というドメイン名そのもの。

再調査のための条件：このセッションのネットワーク許可リストに webservice.rakuten.co.jp、developer.yahoo.co.jp、developers.google.com などの公式ホストを追加し、WebSearch の上限を引き上げる必要がある。
