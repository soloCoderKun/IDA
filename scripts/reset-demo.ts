// デモ用の招待グループ（架空のメンバー）を初期状態に戻す。他の招待グループには触れない。
// 使い方: npm run demo:reset   （IDA_DB_PATH を指定すればそのファイルに対して実行）
import { resetDemo } from "../src/lib/seed.ts";

await resetDemo();
console.log("IDA demo data has been reset.");
