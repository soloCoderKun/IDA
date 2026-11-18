import { AnthropicModelService } from "./anthropic.ts";
import { DemoModelService } from "./demo.ts";
import { OpenAIModelService } from "./openai.ts";
import { ModelUnavailableError, type ModelService } from "./types.ts";

let override: ModelService | null = null;

/** テスト用にモデルを差し替える */
export function setModelServiceForTests(s: ModelService | null) {
  override = s;
}

export type ProviderName = "demo" | "anthropic" | "openai";

/**
 * IDA_AI_PROVIDER: demo | openai | anthropic | auto
 * auto は、サーバー側にキーがあればそのモデル（OpenAI → Anthropic の順）、なければデモ（固定出力）。
 */
export function providerName(): ProviderName {
  const p = process.env.IDA_AI_PROVIDER ?? "demo";
  if (p === "openai" || p === "anthropic") return p;
  if (p === "auto") {
    if (process.env.OPENAI_API_KEY) return "openai";
    if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  }
  return "demo";
}

const unconfigured = (name: string, e: ModelUnavailableError): ModelService => ({
  name: `${name}:unconfigured`,
  turn: () => Promise.reject(e),
  cards: () => Promise.reject(e),
});

/** IDA が使うモデルサービス（1 つの同じサービスが A・B 両方の役を演じる） */
export function getModelService(): ModelService {
  if (override) return override;
  const p = providerName();
  try {
    if (p === "openai") return new OpenAIModelService();
    if (p === "anthropic") return new AnthropicModelService();
  } catch (e) {
    if (e instanceof ModelUnavailableError) return unconfigured(p, e);
    throw e;
  }
  return new DemoModelService();
}

export { ModelUnavailableError };
