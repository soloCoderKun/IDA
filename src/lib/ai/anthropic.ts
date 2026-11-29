import Anthropic from "@anthropic-ai/sdk";
import { CARDS_SYSTEM, TURN_SYSTEM, cardsUserPrompt, turnUserPrompt } from "./prompts.ts";
import { ModelUnavailableError, type CardsInput, type ModelService, type TurnInput } from "./types.ts";

import { CARDS_SCHEMA, TURN_SCHEMA } from "./schemas.ts";
import type { Meter } from "./budget.ts";

export class AnthropicModelService implements ModelService {
  name: string;
  private client: Anthropic;
  private model: string;
  private meter?: Meter;

  constructor(meter?: Meter) {
    this.meter = meter;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new ModelUnavailableError("missing_api_key");
    // logLevel は固定：debug にするとリクエスト本文（プロフィール）がログに出るため
    // Cloudflare では応答後の処理が ~30 秒で打ち切られるため、短いタイムアウト・再試行 1 回にする
    const onWorkers = process.env.IDA_TARGET === "cloudflare";
    this.client = new Anthropic({ apiKey, maxRetries: onWorkers ? 1 : 2, timeout: onWorkers ? 20_000 : 60_000, logLevel: "warn" });
    this.model = process.env.IDA_AI_MODEL || "claude-opus-5-5";
    this.name = `anthropic:${this.model}`;
  }

  private async callJson(system: string, user: string, schema: Record<string, unknown>): Promise<unknown> {
    await this.meter?.check(); // 利用額の上限を超えていたら呼ばない
    let res;
    try {
      res = await this.client.beta.messages.create({
        model: this.model,
        max_tokens: 16000,
        system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        // 安全分類器による拒否時は、サーバー側で適切なモデルに自動フォールバック
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
    } catch (e) {
      const code =
        e instanceof Anthropic.RateLimitError
          ? "rate_limited"
          : e instanceof Anthropic.AuthenticationError
            ? "auth"
            : e instanceof Anthropic.APIConnectionError
              ? "connection"
              : e instanceof Anthropic.APIError
                ? `api_${e.status ?? "unknown"}`
                : "unknown";
      throw new ModelUnavailableError(code);
    }
    await this.meter?.record(res.usage?.input_tokens ?? 0, res.usage?.output_tokens ?? 0);
    if (res.stop_reason === "refusal") throw new ModelUnavailableError("refusal");
    if (res.stop_reason === "max_tokens") throw new ModelUnavailableError("max_tokens");
    const text = res.content
      .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("");
    try {
      return JSON.parse(text);
    } catch {
      return { __invalid: true };
    }
  }

  turn(input: TurnInput) {
    return this.callJson(TURN_SYSTEM, turnUserPrompt(input), TURN_SCHEMA);
  }

  cards(input: CardsInput) {
    return this.callJson(CARDS_SYSTEM, cardsUserPrompt(input), CARDS_SCHEMA);
  }
}
