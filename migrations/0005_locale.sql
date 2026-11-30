-- 本人の画面の言語（ja / en / zh）。AI が作る紹介カードを読み手の言語で書くために使う
ALTER TABLE users ADD COLUMN locale TEXT;
