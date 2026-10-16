import { createHash } from "node:crypto";

/**
 * Read-only V4.10.5 adapter for the immutable PUBLIC question served by the API.
 * Not a browser display receipt, not a persisted score and not a Postgres digest.
 * JSON serialization is explicitly versioned: it must not be compared to the
 * jsonb::text SHA-256 used by the V4.10.4 isolated PostgreSQL laboratory.
 */
export type V4105PublicQuestion = Readonly<{
  id: string;
  interactionType: string;
  prompt: string;
  publicPayload: Record<string, unknown>;
  baseDifficulty: number;
}>;

export type V4105PublicContract = Readonly<{
  version: "v4105-server-public-json-v1";
  scope: "read_only_admin_preview";
  missionRunId: string;
  missionStepId: string;
  releaseId: string;
  interactionId: string;
  digestAlgorithm: "sha256-node-json-v1";
  publicContentDigest: string;
  persisted: false;
  browserDisplayAttested: false;
  historicalDeltaAttested: false;
  scoringEnabled: false;
}>;

const UUID_V4105 = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const bounded = (s: unknown, limit: number): s is string =>
  typeof s === "string" && s.length <= limit && s.trim().length > 0;

export function publicContractV4105(input: Readonly<{
  missionRunId: string;
  missionStepId: string;
  releaseId: string;
  question: V4105PublicQuestion;
}>): V4105PublicContract {
  const { missionRunId, missionStepId, releaseId, question } = input;
  if (!UUID_V4105.test(missionRunId) || !UUID_V4105.test(missionStepId) ||
      !UUID_V4105.test(question.id) || !bounded(releaseId, 120) ||
      !bounded(question.prompt, 4000) ||
      !Number.isInteger(question.baseDifficulty) ||
      question.baseDifficulty < 1 || question.baseDifficulty > 5) {
    throw new Error("V4.10.5: incomplete or invalid authoritative public question context");
  }
  const type = question.interactionType;
  if (!(["qcm", "true_false", "short_answer"] as string[]).includes(type)) {
    throw new Error("V4.10.5: unsupported public interaction format");
  }
  let options: Array<Readonly<{ id: string; label: string }>> = [];
  if (type === "qcm") {
    const rawOptions = question.publicPayload?.options;
    if (!Array.isArray(rawOptions) || rawOptions.length < 2 || rawOptions.length > 20) {
      throw new Error("V4.10.5: missing or invalid QCM options");
    }
    options = rawOptions.map((o: unknown) => {
      if (!o || typeof o !== "object" || Array.isArray(o)) {
        throw new Error("V4.10.5: malformed QCM option");
      }
      const row = o as Record<string, unknown>;
      if (!bounded(row.id, 100) || !bounded(row.label, 500)) {
        throw new Error("V4.10.5: invalid QCM option identity");
      }
      return { id: row.id, label: row.label };
    });
    if (new Set(options.map(o => o.id)).size !== options.length) {
      throw new Error("V4.10.5: duplicate public option identity");
    }
  } else if (question.publicPayload?.options !== undefined &&
             (!Array.isArray(question.publicPayload.options) || question.publicPayload.options.length > 0)) {
    throw new Error("V4.10.5: unexpected options in non-QCM public question");
  }
  // Domain-separated, stable field order; only whitelisted PUBLIC fields.
  const canonicalPublic = JSON.stringify({
    schema: "v4105-server-public-json-v1",
    missionRunId,
    missionStepId,
    releaseId,
    interactionId: question.id,
    interactionType: type,
    baseDifficulty: question.baseDifficulty,
    prompt: question.prompt,
    options,
  });
  const digest = "sha256:" + createHash("sha256").update(canonicalPublic, "utf8").digest("hex");
  return {
    version: "v4105-server-public-json-v1",
    scope: "read_only_admin_preview",
    missionRunId,
    missionStepId,
    releaseId,
    interactionId: question.id,
    digestAlgorithm: "sha256-node-json-v1",
    publicContentDigest: digest,
    persisted: false,
    browserDisplayAttested: false,
    historicalDeltaAttested: false,
    scoringEnabled: false,
  };
}

export function publicContractPreviewEligibleV4105(input: Readonly<{
  optIn: unknown;
  setting: string | undefined;
  vercelEnvironment: string | undefined;
  nodeEnvironment: string | undefined;
  hasAdminMembership: boolean;
  hasMissionContext: boolean;
  versioningActive: boolean;
}>): boolean {
  return input.optIn === true &&
    input.setting === "1" &&
    (input.vercelEnvironment === "preview" || input.vercelEnvironment === "development" ||
      (input.vercelEnvironment === undefined && input.nodeEnvironment === "development")) &&
    input.hasAdminMembership && input.hasMissionContext && input.versioningActive;
}
