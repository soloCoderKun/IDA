// 構造化出力に渡す JSON Schema（文字数などの細かい制約はサーバー側の zod で検証する）
export const TURN_SCHEMA = {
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

export const CARDS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["has_basis", "for_a", "for_b"],
  properties: { has_basis: { type: "boolean" }, for_a: SIDE_SCHEMA, for_b: SIDE_SCHEMA },
};

