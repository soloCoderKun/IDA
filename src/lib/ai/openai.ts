import { CARDS_SYSTEM, TURN_SYSTEM, cardsUserPrompt, turnUserPrompt } from "./prompts.ts";
import { CARDS_SCHEMA, TURN_SCHEMA } from "./schemas.ts";
import { ModelUnavailableError, type CardsInput, type ModelService, type TurnInput } from "./types.ts";
import type { Meter } from "./budget.ts";

// OpenAI（GPT）用。Chat Completions の構造化出力（json_schema, strict）で JSON を受け取り、
// 内容はサーバー側の zod と参照チェックで再検証する（prechat.ts）。
// キーはサーバー側の環境変数 OPENAI_API_KEY からだけ読む。

const ENDPOINT = "https://api.openai.com/v1/chat/completions";

export class OpenAIModelService implements ModelService {
  name: string;
  private key: string;
  private model: string;
  private timeoutMs: number;
  private meter?: Meter;

  constructor(meter?: Meter) {
    this.meter = meter;
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new ModelUnavailableError("missing_api_key");
    this.key = key;
    this.model = process.env.IDA_AI_MODEL_OPENAI || "gpt-5.5";
    this.name = `openai:${this.model}`;
    // Cloudflare では応答後の処理が ~30 秒で打ち切られるため、1 回あたりを短く
    this.timeoutMs = process.env.IDA_TARGET === "cloudflare" ? 12_000 : 45_000;
  }

  private async callJson(system: string, user: string, name: string, schema: Record<string, unknown>): Promise<unknown> {
    const reasoning = /^(gpt-5|o\d)/.test(this.model);
    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
      max_completion_tokens: reasoning ? 4000 : 1200,
      store: false, // 会話・プロフィールの文章を OpenAI 側に保存させない
    };
    if (reasoning) body.reasoning_effort = process.env.IDA_AI_REASONING ?? "low";

    await this.meter?.check(); // 利用額の上限を超えていたら呼ばない
    let res: Response | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { authorization: `Bearer ${this.key}`, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (e) {
        if (attempt === 1) throw new ModelUnavailableError((e as Error)?.name === "TimeoutError" ? "timeout" : "connection");
        continue;
      }
      if (res.status === 429 || res.status >= 500) {
        if (attempt === 1) throw new ModelUnavailableError(res.status === 429 ? "rate_limited" : `api_${res.status}`);
        continue;
      }
      break;
    }
    if (!res) throw new ModelUnavailableError("connection");
    if (res.status === 401 || res.status === 403) throw new ModelUnavailableError("auth");
    if (!res.ok) throw new ModelUnavailableError(`api_${res.status}`);

    const data = (await res.json()) as {
      choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    await this.meter?.record(data.usage?.prompt_tokens ?? 0, data.usage?.completion_tokens ?? 0);
    const choice = data.choices?.[0];
    if (choice?.message?.refusal) throw new ModelUnavailableError("refusal");
    if (choice?.finish_reason === "length") throw new ModelUnavailableError("max_tokens");
    try {
      return JSON.parse(choice?.message?.content ?? "");
    } catch {
      return { __invalid: true };
    }
  }

  turn(input: TurnInput) {
    return this.callJson(TURN_SYSTEM, turnUserPrompt(input), "prechat_turn", TURN_SCHEMA);
  }

  cards(input: CardsInput) {
    return this.callJson(CARDS_SYSTEM, cardsUserPrompt(input), "intro_cards", CARDS_SCHEMA);
  }
}
