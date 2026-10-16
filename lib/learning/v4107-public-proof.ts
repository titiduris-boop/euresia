import { createHash } from "node:crypto";
import type { V4105PublicQuestion } from "./v4105-public-contract";

/**
 * V4.10.7 / v1: UTF-8 byte-length-framed public-content canonicalization.
 * NOT compatible with v4105 JSON digest or v4104 PostgreSQL jsonb::text digest.
 * No normalization: original Unicode byte sequence and QCM display order matter.
 */
export const V4107_PROOF_VERSION = "v4107-utf8-length-v1" as const;
const HEADER = "EURESIA-V4107-PUBLIC-QUESTION-V1\n";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function textField(value: unknown, maxBytes: number, label: string): string {
  if (typeof value !== "string" || !value.trim() || value.includes("\u0000") ||
      Buffer.byteLength(value, "utf8") > maxBytes) {
    throw new Error("V4.10.7 invalid " + label);
  }
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = value.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        throw new Error("V4.10.7 invalid Unicode in " + label);
      }
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      throw new Error("V4.10.7 invalid Unicode in " + label);
    }
  }
  return value;
}
function uuid(value: unknown, label: string): string {
  if (typeof value !== "string" || !UUID.test(value)) {
    throw new Error("V4.10.7 invalid " + label);
  }
  return value.toLowerCase();
}
function byteFrame(value: string): string {
  return Buffer.byteLength(value, "utf8") + ":" + value;
}

export type V4107PublicQuestionInput = Readonly<{
  missionRunId: string;
  missionStepId: string;
  releaseId: string;
  question: V4105PublicQuestion;
}>;

export function canonicalPublicQuestionV4107(input: V4107PublicQuestionInput): string {
  const { question } = input;
  const type = question.interactionType;
  if (type !== "qcm" && type !== "true_false" && type !== "short_answer") {
    throw new Error("V4.10.7 invalid interaction type");
  }
  if (!Number.isInteger(question.baseDifficulty) || question.baseDifficulty < 1 ||
      question.baseDifficulty > 5) {
    throw new Error("V4.10.7 invalid difficulty");
  }
  const rawOptions = question.publicPayload?.options;
  let options: { id: string; label: string }[] = [];
  if (type === "qcm") {
    if (!Array.isArray(rawOptions) || rawOptions.length < 2 || rawOptions.length > 20) {
      throw new Error("V4.10.7 invalid QCM options");
    }
    options = rawOptions.map((row: unknown) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        throw new Error("V4.10.7 invalid QCM option");
      }
      const obj = row as Record<string, unknown>;
      return {
        id: textField(obj.id, 100, "option id"),
        label: textField(obj.label, 500, "option label"),
      };
    });
    if (new Set(options.map(o => o.id)).size !== options.length) {
      throw new Error("V4.10.7 duplicate option id");
    }
  } else if (rawOptions !== undefined &&
             (!Array.isArray(rawOptions) || rawOptions.length !== 0)) {
    throw new Error("V4.10.7 non-QCM cannot have options");
  }
  const fields = [
    uuid(input.missionRunId, "run"),
    uuid(input.missionStepId, "step"),
    textField(input.releaseId, 120, "release"),
    uuid(question.id, "interaction"),
    type,
    String(question.baseDifficulty),
    textField(question.prompt, 4000, "prompt"),
    String(options.length),
    ...options.flatMap(o => [o.id, o.label]),
  ];
  return HEADER + fields.map(byteFrame).join("");
}

export function publicQuestionProofV4107(input: V4107PublicQuestionInput) {
  const canonical = canonicalPublicQuestionV4107(input);
  return {
    version: V4107_PROOF_VERSION,
    digestAlgorithm: "sha256-utf8-framed-v1" as const,
    publicContentDigest: "sha256:" + createHash("sha256").update(canonical, "utf8").digest("hex"),
    browserDisplayAttested: false as const,
    historicalDeltaAttested: false as const,
    scoringEnabled: false as const,
  };
}
