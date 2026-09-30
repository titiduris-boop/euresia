import assert from "node:assert/strict";

import {
  trustedDomainRatingV1,
} from "../lib/learning/domain-rating-trust-v1.ts";

function test(
  name: string,
  fn: () => void,
) {
  try {
    fn();

    console.log(
      `✅ ${name}`,
    );
  } catch (error) {
    console.error(
      `❌ ${name}`,
    );

    throw error;
  }
}

test(
  "No rating falls back to global",
  () => {
    assert.equal(
      trustedDomainRatingV1({
        rating: null,
        confidence: null,
        evidenceCount: null,
        estimateStatus: null,
      }),
      null,
    );
  },
);

test(
  "Initial estimate is not trusted",
  () => {
    assert.equal(
      trustedDomainRatingV1({
        rating: 300,
        confidence: 0.4,
        evidenceCount: 2,
        estimateStatus:
          "initial_estimate",
      }),
      null,
    );
  },
);

test(
  "Established status without enough evidence is rejected",
  () => {
    assert.equal(
      trustedDomainRatingV1({
        rating: 480,
        confidence: 0.8,
        evidenceCount: 7,
        estimateStatus:
          "established",
      }),
      null,
    );
  },
);

test(
  "Established status without enough confidence is rejected",
  () => {
    assert.equal(
      trustedDomainRatingV1({
        rating: 480,
        confidence: 0.64,
        evidenceCount: 12,
        estimateStatus:
          "established",
      }),
      null,
    );
  },
);

test(
  "Reliable established domain rating is trusted",
  () => {
    assert.equal(
      trustedDomainRatingV1({
        rating: 483,
        confidence: 0.72,
        evidenceCount: 12,
        estimateStatus:
          "established",
      }),
      483,
    );
  },
);

console.log("");
console.log(
  "Domain Rating trust V1: OK",
);