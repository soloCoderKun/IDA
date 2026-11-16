import { AnthropicModelService } from "./anthropic.ts";
import { DemoModelService } from "./demo.ts";
import { ModelUnavailableError, type ModelService } from "./types.ts";

let override: ModelService | null = null;

/** テスト用にモデルを差し替える */
export function setModelServiceForTests(s: ModelService | null) {
  override = s;
}

export function providerName(): "demo" | "anthropic" {
  return process.env.IDA_AI_PROVIDER === "anthropic" ? "anthropic" : "demo";
}

/** IDA が使うモデルサービス（1 つの同じサービスが A・B 両方の役を演じる） */
export function getModelService(): ModelService {
  if (override) return override;
  if (providerName() === "anthropic") {
    try {
      return new AnthropicModelService();
    } catch (e) {
      if (e instanceof ModelUnavailableError) {
        return {
          name: "anthropic:unconfigured",
          turn: () => Promise.reject(e),
          cards: () => Promise.reject(e),
        };
      }
      throw e;
    }
  }
  return new DemoModelService();
}

export { ModelUnavailableError };
