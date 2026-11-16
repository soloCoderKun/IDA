import Anthropic from "@anthropic-ai/sdk";
import { CARDS_SYSTEM, TURN_SYSTEM, cardsUserPrompt, turnUserPrompt } from "./prompts.ts";
import { ModelUnavailableError, type CardsInput, type ModelService, type TurnInput } from "./types.ts";

// 構造化出力に渡す JSON Schema（文字数などの細かい制約はサーバー側の zod で検証する）
const TURN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["messages"],
  properties: {
    messages: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "cites"],
        properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } },
      },
    },
  },
};

const SIDE_SCHEMA = {
  anyOf: [
    {
      type: "object",
      additionalProperties: false,
      required: ["connection", "excerpt_ref", "reason_refs", "opener"],
      properties: {
        connection: { type: "string" },
        excerpt_ref: { type: "string" },
        reason_refs: { type: "array", items: { type: "string" } },
        opener: { type: "string" },
      },
    },
    { type: "null" },
  ],
};

const CARDS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["has_basis", "for_a", "for_b"],
  properties: { has_basis: { type: "boolean" }, for_a: SIDE_SCHEMA, for_b: SIDE_SCHEMA },
};

export class AnthropicModelService implements ModelService {
  name: string;
  private client: Anthropic;
  private model: string;

  constructor() {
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
