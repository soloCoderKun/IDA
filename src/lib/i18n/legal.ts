// プライバシーポリシー・利用規約（日本語が正本。英語・中国語は参考訳）。
// 内容は実装に合わせて書いている。データの扱いを変えたら、ここも必ず直すこと。
// 段落は文字列、箇条書きは文字列の配列、リンクは { text, href }。

import type { AboutLocale } from "./about.ts";

/** 同意の対象となる版。内容を実質的に変えたら日付を上げる（既存ユーザーに再同意を求める） */
export const TERMS_VERSION = "2026-11-29";
export const CONTACT_EMAIL = "hello@attention-alpha.com";

const OPENAI_DATA = "https://developers.openai.com/api/docs/guides/your-data";
const OPENAI_PRIVACY = "https://openai.com/policies/row-privacy-policy/"; // 日本など米国・欧州以外の地域向け
const PPC_US = "https://www.ppc.go.jp/enforcement/infoprovision/laws/offshore_report_america/";
const CF_PRIVACY = "https://www.cloudflare.com/privacypolicy/";

export type Block = string | string[] | { text: string; href: string };
export interface LegalDoc {
  title: string;
  updatedLabel: string;
  note?: string; // 参考訳の注記
  intro: string;
  sections: { h: string; body: Block[] }[];
}

const mail = { text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` };

// ---------------------------------------------------------------- 日本語（正本）
const noteJa = "本ページは日本語版を正本とします。英語版・中国語版は参考訳で、内容に違いがある場合は日本語版が優先します。";

const privacyJa: LegalDoc = {
  title: "プライバシーポリシー",
  updatedLabel: "制定日：2026年11月29日",
  note: noteJa,
  intro:
    "IDA（あいだ）（以下「本サービス」）の運営者（以下「運営者」）は、利用者の個人情報を、個人情報の保護に関する法律その他の法令に従い、以下のとおり取り扱います。",
  sections: [
    {
      h: "1. 運営者",
      body: [
        "本サービスは「Attention Alpha」の名称で個人が運営しています。運営者の氏名・住所は、お問い合わせいただければ遅滞なくお知らせします。",
        mail,
      ],
    },
    {
      h: "2. 取得する情報",
      body: [
        [
          "招待コード",
          "ニックネーム、年齢、18歳以上であることの自己申告、探しているつながり（恋愛・友人）、恋愛を選んだ場合の性別と出会いたい相手の性別、紹介を受けたい相手の年齢の範囲",
          "「いま話したいこと」の下書きと、あなたが承認した版",
          "紹介の過程で AI が作る文章（下見の会話、ふたりのつながりの説明、最初の問い）",
          "紹介への返事（「話してみたい」「今回は見送る」）",
          "会話のメッセージ、会話後の振り返り（相手には表示されません）、会話の終了と通報の内容",
          "問いの交換での問いと答え",
          "接続元の IP アドレスから作るハッシュ値（AI の利用額の上限を管理するため。IP アドレスそのものは保存しません）",
          "ログインを保つための cookie と、その照合用のハッシュ値",
          "運用ログ（出来事の種類、内部 ID、件数、エラーの種類。文章の本文は記録しません）",
          "同意した利用規約・プライバシーポリシーの版と日時",
          "お問い合わせの内容",
        ],
      ],
    },
    {
      h: "3. 利用目的",
      body: [
        [
          "本サービスの提供（参加の受付、ログインの維持、紹介相手の選定、紹介カードの作成、会話の場の提供）",
          "年齢や紹介の条件（探しているつながり・年齢の範囲など）の確認",
          "不正な利用や迷惑行為の防止、通報への対応、利用停止の判断",
          "AI の利用額の上限の管理",
          "不具合の調査と、個人を特定しない形での集計によるサービスの改善",
          "お問い合わせへの対応、重要なお知らせ",
        ],
      ],
    },
    {
      h: "4. 他の利用者に表示される情報",
      body: [
        "紹介の相手には、あなたのニックネーム、探しているつながり、あなたが承認した「話したいこと」の一部（原文）、AI が作ったつながりの説明と最初の問いが表示されます。会話がひらいた相手には、あなたが送ったメッセージが表示されます。年齢・性別・振り返り・通報の内容は、相手に表示されません。",
      ],
    },
    {
      h: "5. AI による処理と、外国にある第三者への提供",
      body: [
        "下見の会話と紹介カードを作るため、次の情報を、OpenAI（OpenAI, L.L.C. 等、アメリカ合衆国）の API に送信します。",
        [
          "紹介の候補となった二人のニックネーム",
          "それぞれが承認した「話したいこと」の文章",
          "それをもとに AI が作った下見の会話",
        ],
        "年齢、性別、招待コード、会話のメッセージ、振り返り、通報の内容は送信しません。",
        "送信は、OpenAI 側の保存機能を使わない設定（store: false）で行っています。OpenAI が公表している方針では、API で送られたデータは、送信者が明示的に許可しない限りモデルの学習に使われません。ただし、不正利用の監視のため、最大30日間保持されることがあります。",
        { text: "OpenAI：API のデータの扱い", href: OPENAI_DATA },
        { text: "OpenAI：プライバシーポリシー", href: OPENAI_PRIVACY },
        "提供先の国はアメリカ合衆国です。米国には、連邦レベルで包括的な個人情報保護法はなく、分野ごとの法律や州法により個人情報が保護されています。米国の制度について、個人情報保護委員会がまとめた情報は次のとおりです。",
        { text: "個人情報保護委員会：外国制度（アメリカ合衆国）", href: PPC_US },
        "AI の提供先を変更する場合は、このポリシーを改定し、あらためて同意をお願いします。",
      ],
    },
    {
      h: "6. 保存とホスティング（Cloudflare）",
      body: [
        "本サービスは Cloudflare, Inc.（アメリカ合衆国）のサービス（Cloudflare Workers、D1）上で動いており、第2項の情報はそのデータベースに保存されます。保存先は日本国外のデータセンターとなる場合があります。Cloudflare は、ネットワークの運用と安全のため、接続元の IP アドレスなどのアクセス情報を処理します。",
        { text: "Cloudflare：プライバシーポリシー", href: CF_PRIVACY },
      ],
    },
    {
      h: "7. 第三者への提供",
      body: ["第5項・第6項のほか、法令に基づく場合を除き、本人の同意なく個人情報を第三者に提供しません。"],
    },
    {
      h: "8. 保存期間と削除",
      body: [
        [
          "設定の「話題を取り下げる」を選ぶと、承認済みの話題は公開されなくなり、紹介に使われなくなります。成立していない紹介に残るあなたの文章の写しと下見の会話は削除されます。取り下げた版の記録と、すでにひらいた会話のメッセージは残ります（会話は相手の記録でもあるためです）。",
          "アカウントの削除（退会）は、現在お問い合わせで受け付けています。ご本人であることを確認したうえで、アカウントと関連する情報を削除します。ただし、通報への対応や不正利用の防止のために必要な記録は、必要な期間保存することがあります。",
          "ログインの cookie の有効期間は最長30日です。",
          "AI の利用額の記録（IP アドレスのハッシュ値を含む）は、上限の管理に必要な期間保存します。",
        ],
      ],
    },
    {
      h: "9. 開示などのご請求",
      body: [
        "保有個人データの利用目的の通知、開示、訂正・追加・削除、利用の停止・消去、第三者への提供の停止、第三者提供記録の開示を請求できます。下記の連絡先までメールでご連絡ください。ご本人であることを確認したうえで、遅滞なく対応します。手数料はいただきません。",
        mail,
      ],
    },
    {
      h: "10. 安全管理のための措置",
      body: [
        [
          "通信は暗号化（HTTPS）しています。",
          "ログインのトークンは、ハッシュ値だけを保存しています。IP アドレスもハッシュ値にしてから保存します。",
          "運用ログには、文章の本文を残しません。",
          "会話は、その会話の当事者だけが見られるようにしています。",
          "運営者が文章の本文を確認するのは、通報への対応や不具合の調査など、必要な場合に限ります。",
          "外国の事業者（第5項・第6項）を利用しており、各国の制度を把握したうえで取り扱います。",
        ],
      ],
    },
    {
      h: "11. Cookie と端末への保存",
      body: [
        [
          "ida_session：ログインを保つための cookie です（必須、最長30日）。",
          "端末内の保存（localStorage）：紹介ページの開幕アニメーションを表示したかどうかを記録します。サーバーには送信しません。",
        ],
        "ページの表示状況を把握するため、Cloudflare Web Analytics を使っています。cookie は使わず、表示されたページ、参照元、ブラウザ・端末の種類、おおよその国などの集計に使われます。広告のための cookie・ツールは使っていません。フォントもこのサイトから配信しており、外部のフォントサービスに接続しません。",
      ],
    },
    {
      h: "12. 18歳未満の方",
      body: ["本サービスは18歳以上の方だけがご利用いただけます。18歳未満の方の利用がわかった場合は、アカウントを停止し、情報を削除します。"],
    },
    {
      h: "13. 改定",
      body: ["このポリシーを改定するときは、本サービス上でお知らせします。重要な変更の場合は、あらためて同意をお願いします。"],
    },
    { h: "14. お問い合わせ", body: [mail] },
  ],
};

const termsJa: LegalDoc = {
  title: "利用規約",
  updatedLabel: "制定日：2026年11月29日",
  note: noteJa,
  intro: "この利用規約（以下「本規約」）は、IDA（あいだ）（以下「本サービス」）の利用条件を定めるものです。本サービスを利用するには、本規約とプライバシーポリシーに同意していただく必要があります。",
  sections: [
    {
      h: "1. 本サービスの内容",
      body: [
        "本サービスは、利用者が書いた「いま話したいこと」をもとに、会話のきっかけとなる相手を一人ずつ紹介する、招待制のサービスです。紹介文や最初の問いは AI が提案します。双方が「話してみたい」を選んだときだけ、会話がひらきます。本サービスは試験運用中で、現在は無料です。",
      ],
    },
    {
      h: "2. 利用できる方",
      body: [
        [
          "18歳以上の方",
          "有効な招待コードを持っている方",
          "ご本人として、一人につき一つのアカウントで利用する方",
          "本規約とプライバシーポリシーに同意した方",
        ],
      ],
    },
    {
      h: "3. 禁止事項",
      body: [
        "次の行為を禁止します。",
        [
          "18歳未満の方の利用、年齢やその他の登録内容を偽ること",
          "他人へのなりすまし、他人の情報を無断で書き込むこと",
          "嫌がらせ、脅迫、差別的な言動、性的な言動の強要、相手が望まない連絡を続けること",
          "金銭・物品の要求、投資・副業・宗教・マルチ商法などの勧誘、営業・宣伝",
          "売春・援助交際など、性行為や交際を対価と結びつける行為",
          "相手の同意なく連絡先や外部 SNS の交換を求めること、外部サービスへの誘導",
          "相手から得た情報や会話の内容を、相手の同意なく公開すること",
          "法令や公序良俗に反する行為、犯罪につながる行為",
          "本サービスの運営を妨げる行為、不正なアクセス、自動化された手段による大量の操作",
          "その他、運営者が不適切と判断する行為",
        ],
      ],
    },
    {
      h: "4. 通報と利用停止",
      body: [
        "会話の終了時に、運営者にだけ届く通報を送ることができます。運営者は、通報の内容や利用状況を確認し、本規約に違反すると判断した場合、事前の通知なく、紹介の停止、会話の終了、アカウントの停止・削除などの措置をとることがあります。",
      ],
    },
    {
      h: "5. AI の提案について",
      body: [
        "紹介文、ふたりのつながりの説明、最初の問いは AI が作る提案で、正確さや相手との相性を保証するものではありません。メッセージを書いて送るのは、いつも利用者ご本人です。",
      ],
    },
    {
      h: "6. 利用者どうしのやりとり",
      body: [
        "利用者どうしのやりとりは、ご自身の判断と責任で行ってください。個人情報の開示や、実際に会うかどうかは慎重にご判断ください。トラブルがあった場合は、通報またはお問い合わせでお知らせください。",
      ],
    },
    {
      h: "7. 投稿した内容",
      body: [
        "利用者が書いた文章の権利は、利用者に残ります。利用者は、本サービスの提供（紹介カードの作成、AI による処理、相手への表示を含む）に必要な範囲で、運営者がその文章を利用することを許諾します。",
      ],
    },
    {
      h: "8. サービスの変更・中断・終了",
      body: ["運営者は、事前の通知なく本サービスの内容を変更し、または提供を中断・終了することがあります。"],
    },
    {
      h: "9. 免責",
      body: [
        "運営者は、本サービスに不具合がないこと、紹介や会話によって特定の結果が得られることを保証しません。運営者の故意または重大な過失による場合を除き、本サービスに関して利用者に生じた損害についての運営者の責任は、直接かつ通常の損害に限ります。利用者どうしの間で生じたトラブルについて、運営者は責任を負いません。ただし、法令により運営者の責任を制限できない場合は、この限りではありません。",
      ],
    },
    {
      h: "10. 規約の変更",
      body: ["運営者は、必要に応じて本規約を変更できます。変更するときは本サービス上でお知らせし、重要な変更の場合は、あらためて同意をお願いします。"],
    },
    {
      h: "11. 準拠法と管轄",
      body: ["本規約は日本法に従って解釈されます。本サービスに関して紛争が生じた場合は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。"],
    },
    { h: "12. お問い合わせ", body: [mail] },
  ],
};

// ---------------------------------------------------------------- English (reference)
const noteEn = "This English text is a reference translation. The Japanese version is authoritative and prevails in case of any difference.";

const privacyEn: LegalDoc = {
  title: "Privacy policy",
  updatedLabel: "Effective: 29 November 2026",
  note: noteEn,
  intro:
    "The operator (“we”) of IDA (“the Service”) handles users' personal information as described below, in accordance with Japan's Act on the Protection of Personal Information and other applicable laws.",
  sections: [
    {
      h: "1. Operator",
      body: [
        "The Service is run by an individual under the name “Attention Alpha”. We will promptly provide the operator's name and address on request.",
        mail,
      ],
    },
    {
      h: "2. Information we collect",
      body: [
        [
          "Invite code",
          "Nickname, age, your self-declaration that you are 18 or over, the kind of connection you are looking for (dating / friends), and — for dating — your gender, the gender(s) you want to meet, and the age range you want to be introduced to",
          "Drafts of “what I want to talk about” and the version you approve",
          "Text generated by AI during an introduction (the preview conversation, the explanation of what connects you, and the first question)",
          "Your response to an introduction (“I'd like to talk” / “Not this time”)",
          "Messages, your private reflection after a conversation (never shown to the other person), and conversation endings and reports",
          "Questions and answers in the question exchange",
          "A hash derived from your IP address (to enforce AI spending limits; we do not store the IP address itself)",
          "A cookie that keeps you signed in, and a hash used to verify it",
          "Operational logs (event type, internal IDs, counts and error types — never the text you write)",
          "The version and time of the Terms and Privacy Policy you agreed to",
          "Anything you send us when you contact us",
        ],
      ],
    },
    {
      h: "3. Why we use it",
      body: [
        [
          "To provide the Service (accepting sign-ups, keeping you signed in, choosing who to introduce, creating introduction cards, and hosting conversations)",
          "To check age and introduction conditions (connection type, age range, etc.)",
          "To prevent misuse and harassment, handle reports and decide on suspensions",
          "To enforce AI spending limits",
          "To investigate bugs and improve the Service using aggregated data that does not identify individuals",
          "To answer enquiries and send important notices",
        ],
      ],
    },
    {
      h: "4. What other users see",
      body: [
        "The person you are introduced to sees your nickname, the kind of connection you are looking for, part of your approved “what I want to talk about” (verbatim), and the AI-written explanation and first question. Once a conversation opens, they see the messages you send. Your age, gender, reflections and reports are never shown to them.",
      ],
    },
    {
      h: "5. AI processing and provision to a third party in a foreign country",
      body: [
        "To create preview conversations and introduction cards, we send the following to the API of OpenAI (OpenAI, L.L.C. and affiliates, United States):",
        ["The nicknames of the two people being considered", "The “what I want to talk about” text each of them approved", "The preview conversation the AI writes from it"],
        "We do not send age, gender, invite codes, messages, reflections or reports.",
        "Requests are sent with OpenAI's storage feature turned off (store: false). According to OpenAI's published policy, data sent via the API is not used to train its models unless the sender explicitly opts in, but it may be retained for up to 30 days for abuse monitoring.",
        { text: "OpenAI: how API data is handled", href: OPENAI_DATA },
        { text: "OpenAI: Privacy Policy", href: OPENAI_PRIVACY },
        "The recipient country is the United States. The US has no comprehensive federal privacy law; personal information is protected by sector-specific federal laws and state laws. Information on the US system compiled by Japan's Personal Information Protection Commission (in Japanese):",
        { text: "PPC: Foreign systems (United States)", href: PPC_US },
        "If we change AI providers, we will update this policy and ask for your consent again.",
      ],
    },
    {
      h: "6. Storage and hosting (Cloudflare)",
      body: [
        "The Service runs on Cloudflare, Inc. (United States) services (Cloudflare Workers and D1), and the information in section 2 is stored in that database, which may be located in data centres outside Japan. Cloudflare processes access information such as IP addresses to operate and secure its network.",
        { text: "Cloudflare: Privacy Policy", href: CF_PRIVACY },
      ],
    },
    { h: "7. Sharing with third parties", body: ["Apart from sections 5 and 6, we do not provide personal information to third parties without your consent, except where required by law."] },
    {
      h: "8. Retention and deletion",
      body: [
        [
          "If you choose “Withdraw my topics” in Settings, your approved topics stop being shown and are no longer used for introductions. Copies of your text in introductions that did not lead to a conversation, and the related preview conversations, are deleted. The record of the withdrawn version and the messages in conversations that already opened remain (a conversation is also the other person's record).",
          "Account deletion is currently handled by email. After confirming your identity we delete your account and related information, except records we need to keep for a period to handle reports or prevent misuse.",
          "The sign-in cookie lasts at most 30 days.",
          "AI spending records (including IP hashes) are kept as long as needed to enforce the limits.",
        ],
      ],
    },
    {
      h: "9. Your requests",
      body: [
        "You may ask us to notify you of the purpose of use, disclose, correct, add to or delete your data, stop using or erase it, stop providing it to third parties, or disclose records of provision to third parties. Email us below. We will respond promptly after confirming your identity, free of charge.",
        mail,
      ],
    },
    {
      h: "10. Security measures",
      body: [
        [
          "All traffic is encrypted (HTTPS).",
          "Only hashes of sign-in tokens are stored; IP addresses are hashed before storage.",
          "Operational logs never contain the text you write.",
          "A conversation can be seen only by the people in it.",
          "We look at message text only when necessary, for example to handle a report or investigate a bug.",
          "We use foreign providers (sections 5 and 6) and handle data with an understanding of the relevant countries' systems.",
        ],
      ],
    },
    {
      h: "11. Cookies and on-device storage",
      body: [
        [
          "ida_session: keeps you signed in (essential, up to 30 days).",
          "On-device storage (localStorage): remembers whether you have seen the opening animation on the About page. It is never sent to our server.",
        ],
        "We use Cloudflare Web Analytics to understand page views. It uses no cookies and aggregates the pages viewed, referrers, browser and device types, and approximate country. We use no advertising cookies or tools. Fonts are served from this site; we do not connect to external font services.",
      ],
    },
    { h: "12. People under 18", body: ["The Service is only for people aged 18 or over. If we learn that someone under 18 is using it, we will suspend the account and delete the information."] },
    { h: "13. Changes", body: ["We will announce changes to this policy in the Service, and ask for consent again for significant changes."] },
    { h: "14. Contact", body: [mail] },
  ],
};

const termsEn: LegalDoc = {
  title: "Terms of use",
  updatedLabel: "Effective: 29 November 2026",
  note: noteEn,
  intro: "These Terms set out the conditions for using IDA (“the Service”). To use the Service you must agree to these Terms and the Privacy Policy.",
  sections: [
    {
      h: "1. The Service",
      body: [
        "The Service is an invite-only service that introduces you to one person at a time, based on what you write you want to talk about. AI suggests the introduction text and a first question. A conversation opens only when both people choose “I'd like to talk”. The Service is in a trial phase and is currently free.",
      ],
    },
    { h: "2. Who may use it", body: [["People aged 18 or over", "People with a valid invite code", "People using one account each, as themselves", "People who have agreed to these Terms and the Privacy Policy"]] },
    {
      h: "3. Prohibited conduct",
      body: [
        "You must not:",
        [
          "Use the Service if you are under 18, or misrepresent your age or other registration details",
          "Impersonate anyone, or post other people's information without permission",
          "Harass, threaten, discriminate, pressure anyone sexually, or keep contacting someone who does not want it",
          "Ask for money or goods, or solicit for investments, side businesses, religion, multi-level marketing, sales or advertising",
          "Link sex or dating to payment (including prostitution or “compensated dating”)",
          "Push for contact details or external social accounts without the other person's consent, or steer people to outside services",
          "Publish information or conversations obtained from another person without their consent",
          "Break the law or public order, or act in ways that lead to crime",
          "Interfere with the Service, access it without authorisation, or operate it in bulk by automated means",
          "Do anything else we reasonably consider inappropriate",
        ],
      ],
    },
    { h: "4. Reports and suspension", body: ["When ending a conversation you can send a report that only we receive. If we find a breach of these Terms, we may, without prior notice, stop introductions, end conversations, or suspend or delete accounts."] },
    { h: "5. About AI suggestions", body: ["The introduction text, the explanation of what connects you and the first question are suggestions made by AI. They do not guarantee accuracy or compatibility. Messages are always written and sent by you."] },
    { h: "6. Dealings between users", body: ["Your dealings with other users are your own responsibility. Take care when sharing personal information or deciding whether to meet in person. Tell us about any problem through a report or by email."] },
    { h: "7. Your content", body: ["You keep the rights to what you write. You allow us to use it as needed to provide the Service, including creating introduction cards, processing it with AI and showing it to the other person."] },
    { h: "8. Changes, interruptions and ending the Service", body: ["We may change, interrupt or end the Service without prior notice."] },
    {
      h: "9. Disclaimer",
      body: [
        "We do not guarantee that the Service is free of defects or that introductions or conversations will lead to any particular result. Except in cases of our wilful misconduct or gross negligence, our liability for damage arising from the Service is limited to direct and ordinary damage. We are not responsible for disputes between users. This does not apply where the law does not allow our liability to be limited.",
      ],
    },
    { h: "10. Changes to these Terms", body: ["We may change these Terms when necessary. We will announce changes in the Service, and ask for consent again for significant changes."] },
    { h: "11. Governing law and jurisdiction", body: ["These Terms are governed by the laws of Japan. The Tokyo District Court has exclusive jurisdiction in the first instance over disputes relating to the Service."] },
    { h: "12. Contact", body: [mail] },
  ],
};

// ---------------------------------------------------------------- 中文（参考译文）
const noteZh = "本中文文本为参考译文。日文版本为正本，如有不一致，以日文版本为准。";

const privacyZh: LegalDoc = {
  title: "隐私政策",
  updatedLabel: "制定日期：2026年11月29日",
  note: noteZh,
  intro: "IDA（あいだ）（以下称「本服务」）的运营者（以下称「我们」）依照日本《个人信息保护法》及其他相关法律，按以下方式处理用户的个人信息。",
  sections: [
    { h: "1. 运营者", body: ["本服务由个人以「Attention Alpha」的名义运营。如您询问，我们会及时告知运营者的姓名和地址。", mail] },
    {
      h: "2. 我们收集的信息",
      body: [
        [
          "邀请码",
          "昵称、年龄、已满 18 岁的自我声明、想找的关系类型（恋爱 / 朋友），以及选择恋爱时您的性别、想认识的对象的性别、希望被介绍的对象年龄范围",
          "「现在想聊的事」的草稿和您确认过的版本",
          "介绍过程中 AI 生成的文字（预聊、你们之间联系的说明、开场问题）",
          "您对介绍的回应（「想聊聊」/「这次先不了」）",
          "聊天消息、对话后的私密记录（不会显示给对方）、结束对话和举报的内容",
          "「交换问题」中的问题和回答",
          "由您的 IP 地址生成的哈希值（用于管理 AI 费用上限；不保存 IP 地址本身）",
          "保持登录用的 cookie，以及用于核对它的哈希值",
          "运行日志（事件类型、内部 ID、数量和错误类型；绝不记录您写的正文）",
          "您同意的用户条款和隐私政策的版本与时间",
          "您联系我们时发送的内容",
        ],
      ],
    },
    {
      h: "3. 使用目的",
      body: [
        [
          "提供本服务（接受注册、保持登录、选择介绍对象、制作介绍卡片、提供对话空间）",
          "确认年龄和介绍条件（关系类型、年龄范围等）",
          "防止不当使用和骚扰、处理举报、决定是否停止使用",
          "管理 AI 费用上限",
          "排查故障，并以不识别个人的统计方式改进服务",
          "回复咨询、发送重要通知",
        ],
      ],
    },
    { h: "4. 其他用户能看到的信息", body: ["被介绍的对象能看到：您的昵称、想找的关系类型、您确认过的「想聊的事」的一部分（原文）、AI 写的联系说明和开场问题。对话打开后，对方能看到您发送的消息。您的年龄、性别、私密记录和举报内容不会显示给对方。"] },
    {
      h: "5. AI 处理与向境外第三方提供",
      body: [
        "为了生成预聊和介绍卡片，我们会把以下信息发送到 OpenAI（OpenAI, L.L.C. 等，美国）的 API：",
        ["被列为介绍候选的两个人的昵称", "两人各自确认过的「想聊的事」的文字", "AI 据此写出的预聊内容"],
        "我们不发送年龄、性别、邀请码、聊天消息、私密记录和举报内容。",
        "发送时关闭了 OpenAI 的存储功能（store: false）。根据 OpenAI 公布的政策，通过 API 发送的数据除非发送方明确同意，否则不会用于训练模型；但为了监测滥用，最多可能保留 30 天。",
        { text: "OpenAI：API 数据的处理方式", href: OPENAI_DATA },
        { text: "OpenAI：隐私政策", href: OPENAI_PRIVACY },
        "接收方所在国家为美国。美国没有联邦层面的综合性个人信息保护法，个人信息由各领域的联邦法律和州法律保护。日本个人信息保护委员会整理的美国制度资料（日文）：",
        { text: "个人信息保护委员会：外国制度（美国）", href: PPC_US },
        "如更换 AI 服务提供方，我们会修订本政策并重新征求您的同意。",
      ],
    },
    {
      h: "6. 存储与托管（Cloudflare）",
      body: [
        "本服务运行在 Cloudflare, Inc.（美国）的服务（Cloudflare Workers、D1）上，第 2 条所列信息保存在其数据库中，存储位置可能是日本以外的数据中心。Cloudflare 会为运营和保护其网络而处理 IP 地址等访问信息。",
        { text: "Cloudflare：隐私政策", href: CF_PRIVACY },
      ],
    },
    { h: "7. 向第三方提供", body: ["除第 5、6 条外，除法律规定的情形外，未经本人同意，我们不会向第三方提供个人信息。"] },
    {
      h: "8. 保存期限与删除",
      body: [
        [
          "在设置中选择「撤下话题」后，已确认的话题将不再公开，也不再用于介绍。未促成对话的介绍中留存的您的文字副本和相关预聊会被删除。已撤下版本的记录和已经打开的对话中的消息会保留（对话同时也是对方的记录）。",
          "删除账号（注销）目前通过邮件受理。确认是本人后，我们会删除账号及相关信息；但为处理举报或防止不当使用所需的记录，可能会在必要期间内保留。",
          "登录 cookie 的有效期最长为 30 天。",
          "AI 费用记录（包括 IP 哈希值）在管理上限所需的期间内保存。",
        ],
      ],
    },
    { h: "9. 查询、更正等请求", body: ["您可以请求我们告知使用目的、公开、更正、补充或删除您的数据、停止使用或消除、停止向第三方提供、公开向第三方提供的记录。请发邮件至下方地址。确认是本人后，我们会及时免费处理。", mail] },
    {
      h: "10. 安全管理措施",
      body: [
        [
          "所有通信都经过加密（HTTPS）。",
          "登录令牌只保存哈希值；IP 地址也会先转为哈希值再保存。",
          "运行日志中不保留您写的正文。",
          "对话只有对话双方能看到。",
          "只有在处理举报或排查故障等必要时，我们才会查看正文。",
          "我们使用境外服务商（第 5、6 条），并在了解相关国家制度的基础上处理数据。",
        ],
      ],
    },
    {
      h: "11. Cookie 与设备内存储",
      body: [
        ["ida_session：用于保持登录（必需，最长 30 天）。", "设备内存储（localStorage）：记录您是否看过介绍页的开场动画，不会发送到服务器。"],
        "为了解页面浏览情况，我们使用 Cloudflare Web Analytics。它不使用 cookie，用于统计被浏览的页面、来源、浏览器和设备类型、大致国家等。我们不使用任何广告用的 cookie 或工具。字体由本站直接提供，不连接外部字体服务。",
      ],
    },
    { h: "12. 未满 18 岁的用户", body: ["本服务仅限 18 岁以上的人使用。如发现未满 18 岁的用户，我们将停用其账号并删除相关信息。"] },
    { h: "13. 修订", body: ["修订本政策时，我们会在本服务中公告；如属重要变更，会重新征求您的同意。"] },
    { h: "14. 联系方式", body: [mail] },
  ],
};

const termsZh: LegalDoc = {
  title: "用户条款",
  updatedLabel: "制定日期：2026年11月29日",
  note: noteZh,
  intro: "本用户条款（以下称「本条款」）规定了使用 IDA（あいだ）（以下称「本服务」）的条件。使用本服务前，您需要同意本条款和隐私政策。",
  sections: [
    { h: "1. 服务内容", body: ["本服务是一项邀请制服务，根据您写下的「现在想聊的事」，每次为您介绍一位可能聊得来的人。介绍文字和开场问题由 AI 提出建议。只有双方都选择「想聊聊」，对话才会打开。本服务目前处于试运行阶段，免费使用。"] },
    { h: "2. 使用资格", body: [["年满 18 岁", "持有有效的邀请码", "以本人身份、每人只使用一个账号", "已同意本条款和隐私政策"]] },
    {
      h: "3. 禁止行为",
      body: [
        "禁止以下行为：",
        [
          "未满 18 岁者使用本服务，或虚报年龄等注册信息",
          "冒充他人，或未经许可写入他人信息",
          "骚扰、威胁、歧视、强迫性的性言行，或持续联系不希望被联系的人",
          "索要钱财物品，或招揽投资、副业、宗教、传销、推销、广告",
          "将性行为或交往与金钱挂钩（包括卖淫、「援助交际」等）",
          "未经对方同意要求交换联系方式或外部社交账号，或引导到外部服务",
          "未经对方同意公开从对方处得到的信息或对话内容",
          "违反法律或公序良俗、可能导致犯罪的行为",
          "妨碍本服务运营、未经授权访问、以自动化手段进行大量操作",
          "其他运营者合理认为不当的行为",
        ],
      ],
    },
    { h: "4. 举报与停止使用", body: ["结束对话时，您可以发送只有运营者能看到的举报。如确认存在违反本条款的情况，运营者可以不经事先通知，采取停止介绍、结束对话、停用或删除账号等措施。"] },
    { h: "5. 关于 AI 的建议", body: ["介绍文字、联系说明和开场问题都是 AI 提出的建议，不保证准确，也不保证与对方合得来。消息永远由您本人写下并发送。"] },
    { h: "6. 用户之间的交流", body: ["用户之间的交流请自行判断、自行负责。公开个人信息或决定是否见面时请谨慎。如遇问题，请通过举报或邮件告诉我们。"] },
    { h: "7. 您发布的内容", body: ["您写下的文字的权利归您所有。您同意运营者在提供本服务所需的范围内（包括制作介绍卡片、由 AI 处理、向对方显示）使用这些文字。"] },
    { h: "8. 服务的变更、中断与终止", body: ["运营者可以不经事先通知变更本服务内容，或中断、终止提供本服务。"] },
    { h: "9. 免责", body: ["运营者不保证本服务没有缺陷，也不保证介绍或对话会带来特定结果。除运营者存在故意或重大过失的情形外，运营者对因本服务给用户造成的损害所承担的责任，仅限于直接且通常的损害。对于用户之间发生的纠纷，运营者不承担责任。但法律规定不得限制运营者责任的情形除外。"] },
    { h: "10. 条款的变更", body: ["运营者可在必要时变更本条款。变更时会在本服务中公告；如属重要变更，会重新征求您的同意。"] },
    { h: "11. 准据法与管辖", body: ["本条款依日本法律解释。与本服务有关的纠纷，以东京地方法院为第一审专属协议管辖法院。"] },
    { h: "12. 联系方式", body: [mail] },
  ],
};

export const legalDocs: Record<"privacy" | "terms", Record<AboutLocale, LegalDoc>> = {
  privacy: { ja: privacyJa, en: privacyEn, zh: privacyZh },
  terms: { ja: termsJa, en: termsEn, zh: termsZh },
};

/** フッターなどの短い文言 */
export const legalUi: Record<AboutLocale, { privacy: string; terms: string; contact: string; operator: string }> = {
  ja: { privacy: "プライバシーポリシー", terms: "利用規約", contact: "お問い合わせ", operator: "運営：Attention Alpha" },
  en: { privacy: "Privacy policy", terms: "Terms of use", contact: "Contact", operator: "Operated by Attention Alpha" },
  zh: { privacy: "隐私政策", terms: "用户条款", contact: "联系我们", operator: "运营：Attention Alpha" },
};
