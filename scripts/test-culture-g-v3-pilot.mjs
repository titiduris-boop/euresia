import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const pilotRoot = path.resolve("docs/editorial/v3/pilote");
const domains = new Map([
  ["economie", "Économie"],
  ["sciences", "Sciences"],
  ["politique-institutions", "Politique & Institutions"],
  ["arts-culture", "Arts & Culture"],
  ["geographie", "Géographie"],
  ["histoire", "Histoire"],
  ["sport", "Sport"],
]);
const catalogRoot = path.resolve("content/nodes");
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const seenIds = new Set(), seenSlugs = new Set(), seenNodes = new Set();
const all = [];
const types = { qcm: 0, short_answer: 0, true_false: 0 };
const review = { flags: 0, changedTargets: 0, flippedAnswers: 0 };

for (const [folder, domain] of domains) {
  const filename = path.join(pilotRoot, folder + ".json");
  const doc = read(filename);
  assert.equal(doc.schema_version, "v3-proposals-2", folder);
  assert.equal(doc.editorial_track, "ACCUEIL_ACCESSIBLE", folder);
  assert.equal(doc.source_release, "culture-g-v2-f67f6a8af8591ee4", folder);
  assert.equal(doc.status, "EDITORIAL_DRAFT_NOT_FOR_IMPORT", folder);
  assert.equal(doc.domain, domain, folder);
  assert.equal(doc.entries.length, 10, folder);
  const local = { qcm: 0, short_answer: 0, true_false: 0 };
  for (const entry of doc.entries) {
    const label = entry.interaction_slug;
    assert.equal(entry.domain, domain, label);
    assert.equal(typeof entry.interaction_id, "string", label);
    assert.match(entry.interaction_id, /^[0-9a-f-]{36}$/i, label);
    assert.ok(!seenIds.has(entry.interaction_id), "duplicate ID " + label);
    assert.ok(!seenSlugs.has(label), "duplicate slug " + label);
    seenIds.add(entry.interaction_id);
    seenSlugs.add(label);
    assert.ok(!seenNodes.has(entry.node_slug), "same knowledge used twice " + entry.node_slug);
    seenNodes.add(entry.node_slug);
    assert.ok(["qcm", "true_false", "short_answer"].includes(entry.type), label);
    local[entry.type]++;
    types[entry.type]++;
    assert.ok(entry.review.status === "A_VALIDER", "pilot cannot be pre-approved " + label);
    if (entry.review.priority === "P0_RECONSIDER_TOPIC") review.flags++;
    if (entry.review.answer_target_changed) review.changedTargets++;
    if (entry.review.truth_value_changed) review.flippedAnswers++;
    assert.equal(entry.review.source_check_required, true, label);
    assert.equal(entry.review.scoring_check_required, true, label);
    assert.ok(entry.review.reason?.trim(), "missing rationale " + label);
    assert.ok(entry.base.prompt?.trim(), "missing active source " + label);
    assert.ok(entry.proposed.prompt?.trim(), "missing proposal " + label);
    if (entry.base.prompt === entry.proposed.prompt) {
      assert.equal(entry.proposed.player_level, "Découverte", "unchanged question must already be straightforward " + label);
    }
    assert.ok(entry.base.explanation?.trim() && entry.proposed.explanation?.trim(), label);
    assert.ok(["Découverte","Curiosité"].includes(entry.proposed.player_level), "beginner pilot contains an advanced topic " + label);
    assert.equal(entry.review.topic_simplified, true, "topic not reviewed for accessibility " + label);
    assert.ok(!/entropie|thermodynamique|gyre|habeas corpus|avantage comparatif|classification sportive/i.test(entry.proposed.prompt), "advanced topic still in beginner pilot " + label);
    assert.ok(entry.proposed.prompt.length <= 165, "question too long in beginner pilot " + label);

    // Validate the exact public source slug against the JSON catalogue, without
    // requiring the beta draft to alter any published content.
    const nodeFile = path.join(catalogRoot, folder, entry.node_slug + ".json");
    assert.ok(fs.existsSync(nodeFile), "node missing from Git " + label);
    const node = read(nodeFile);
    assert.equal(node.slug, entry.node_slug, label);
    const interaction = node.interactions?.find(i => i.slug === label);
    assert.ok(interaction, "interaction missing from Git " + label);
    assert.equal(({QCM:"qcm",SHORT_ANSWER:"short_answer",TRUE_FALSE:"true_false"})[interaction.type], entry.type, label);

    if (entry.type === "qcm") {
      const oldOptions = entry.base.public_payload?.options;
      const nextOptions = entry.proposed.public_payload?.options;
      assert.ok(Array.isArray(oldOptions) && oldOptions.length === 4, label);
      assert.ok(Array.isArray(nextOptions) && nextOptions.length === 4, label);
      assert.deepEqual(nextOptions.map(o => o.id), oldOptions.map(o => o.id), "QCM IDs changed " + label);
      assert.equal(new Set(nextOptions.map(o => o.label.trim().toLowerCase())).size, 4, "duplicate distractors " + label);
      assert.ok(nextOptions.some(o => o.id === entry.proposed.solution_payload.correct_option_id), "correct ID missing " + label);
      assert.equal(entry.proposed.solution_payload.correct_option_id, entry.base.solution_payload.correct_option_id,
        "key changed without explicit option-ID review " + label);
    } else if (entry.type === "short_answer") {
      assert.ok(Array.isArray(entry.proposed.solution_payload.accepted_answers), label);
      assert.ok(entry.proposed.solution_payload.accepted_answers.length > 0, label);
      // No unverified new variants can enter the scoring payload in a proposal.
      assert.deepEqual(entry.proposed.solution_payload, entry.base.solution_payload, "short answer scoring drift " + label);
    } else {
      const before = entry.base.solution_payload.value, after = entry.proposed.solution_payload.value;
      assert.equal(typeof before, "boolean", label);
      assert.equal(typeof after, "boolean", label);
      assert.equal(entry.review.truth_value_changed, before !== after, "undocumented truth-value change " + label);
    }
    all.push(entry);
  }
  assert.equal(local.qcm + local.short_answer + local.true_false, 10, "ten items per domain " + folder);
  assert.ok(local.qcm >= 5 && local.true_false >= 2, "accessible mixed formats per domain " + folder);
}
// The offline reviewer is self-contained and must match the 70 proposal files.
const html = fs.readFileSync(path.resolve("docs/editorial/v3/ATELIER_REVUE_70.html"), "utf8");
const embedded = html.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(embedded, "offline reviewer missing its local JSON catalogue");
const reviewEntries = JSON.parse(embedded[1]);
assert.equal(reviewEntries.length, 70, "reviewer must show all 70 questions");
assert.deepEqual(reviewEntries.map(x => x.interaction_slug).sort(), all.map(x => x.interaction_slug).sort(),
  "reviewer is out of sync with source proposals");
for (const entry of reviewEntries) {
  const reference = all.find(x => x.interaction_slug === entry.interaction_slug);
  assert.equal(entry.proposed.prompt, reference.proposed.prompt, "reviewer question outdated");
  assert.deepEqual(entry.proposed.solution_payload, reference.proposed.solution_payload, "reviewer solution outdated");
}
assert.doesNotMatch(html, /<script\s+src=/i, "reviewer must not depend on network scripts");
assert.equal(all.length, 70);
assert.deepEqual(types, { qcm: 50, short_answer: 4, true_false: 16 });
assert.equal(seenNodes.size, 70, "70 distinct knowledge topics");
const answerExamples = new Map([
  ["premieres-villes-ecriture-mesopotamie-reponse-courte","tigre"],
  ["mur-berlin-mois-short","novembre"],
  ["nil-pays-embouchure-short","égypte"],
  ["jeux-olympiques-antiques-olympie-short","quatre ans"],
]);
for (const [slug, sample] of answerExamples) {
  const found = all.find(x => x.interaction_slug === slug);
  assert.ok(found && found.type === "short_answer", "expected straightforward free response " + slug);
  assert.ok(found.proposed.solution_payload.accepted_answers.some(x => x.toLowerCase().includes(sample)), "ordinary answer not accepted " + slug);
}
assert.equal(html.includes("v3-accessible-70-review"), true, "old browser ratings must not contaminate new beta");
assert.equal(html.includes('id="levelFilter"'), true, "viewer must filter by approachable level");
console.log(JSON.stringify({
  status:"PILOT_VALID_DRAFT_ONLY",
  count:all.length, domains:domains.size, formats:types, editorial_flags:review,
  publishable:false, supabase_writes:0,
}, null, 2));
