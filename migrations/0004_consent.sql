-- 利用規約・プライバシーポリシー（OpenAI への送信を含む）への同意の記録
ALTER TABLE users ADD COLUMN terms_version TEXT;
ALTER TABLE users ADD COLUMN terms_accepted_at INTEGER;
