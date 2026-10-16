/**
 * Local, opt-in V4.9.3 integration. No network, no Supabase, no Git activity.
 * --check: validate both targets and show planned changes, no modifications.
 * --apply: create OS temporary backups, then update the two existing files.
 * Idempotent: re-running leaves an already patched installation untouched.
 */
import {readFileSync, writeFileSync, mkdtempSync, copyFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {tmpdir} from "node:os";
import process from "node:process";

const mode = process.argv[2];
if (!(["--check", "--apply"].includes(mode))) {
  console.error("Usage: node scripts/install-scoring-interpretation-v4-9-3.mjs --check|--apply");
  process.exitCode = 2;
} else {
  try {
    const root = process.cwd();
    const componentPath = "components/admin/scoring-lab-v4-9-2.tsx";
    const testPath = "scripts/test-admin-scoring-v4-9-2.mts";
    const page = readFileSync(resolve(root, "app/admin/v4-lab/scoring/page.tsx"), "utf8");
    const source = readFileSync(resolve(root, componentPath), "utf8");
    const testSource = readFileSync(resolve(root, testPath), "utf8");
    readFileSync(resolve(root, "components/admin/scoring-interpretation-v4-9-3.tsx"), "utf8");
    readFileSync(resolve(root, "lib/admin/scoring-interpretation-v4-9-3.ts"), "utf8");
    if (!page.includes("await requireAdminV1()") || !page.includes("buildScoringLabV492()")) {
      throw new Error("Expected server authorization/data flow not present. Stop and review the route.");
    }
    if (/export\s+const\s+dynamic\b/.test(page)) {
      throw new Error("Remove export const dynamic from route page.tsx for Next 16 cacheComponents before patching.");
    }
    function replaceOne(text, before, after, label) {
      if (text.includes(after)) return text;
      if (text.split(before).length !== 2) throw new Error(`Unexpected ${label} anchor: no file modified`);
      return text.replace(before, after);
    }
    const importLine = 'import {ScoringInterpretationV493} from "@/components/admin/scoring-interpretation-v4-9-3";';
    let next = replaceOne(source,
      'import Link from "next/link";',
      'import Link from "next/link";\n' + importLine,
      "client import");
    next = replaceOne(next,
      '      <section aria-labelledby="score-models-title" className="space-y-4">',
      '      <ScoringInterpretationV493 scenario={scenario} stage={current} scope={scope}/>\n      <section aria-labelledby="score-models-title" className="space-y-4">',
      "readiness section");
    next = replaceOne(next,
      '{signed(change)} <span className="font-normal text-slate-500">sur la mission</span>',
      '{change === null && now && !before ? "Première estimation" : signed(change)} <span className="font-normal text-slate-500">sur la mission</span>',
      "first-estimate label");
    next = replaceOne(next,
      'C4 prot&eacute;g&eacute;e : {signed(guardedDelta)}. V4.9.1 : {signed(stableDelta)}.',
      'C4 prot&eacute;g&eacute;e : {c4After && !c4Before ? "Première estimation" : signed(guardedDelta)}. V4.9.1 : {stableAfter && !stableBefore ? "Première estimation" : signed(stableDelta)}.',
      "first estimate in teaching copy");
    next = replaceOne(next,
      '<span>Fiabilit&eacute; du mod&egrave;le</span>',
      '<span>Indice interne du mod&egrave;le</span>',
      "internal reliability label");
    next = replaceOne(next,
      'strokeWidth="2.8" strokeLinejoin="round"',
      'strokeWidth="2.8" strokeDasharray={m.id === "v491" ? "7 5" : undefined} strokeLinejoin="round"',
      "dashed stabilized line");
    next = replaceOne(next,
      'Missions r&eacute;elles V4.8 &nearr;',
      'Missions r&eacute;elles V4.8 &#8599;',
      "real missions link");
    next = replaceOne(next,
      'Exp&eacute;rimentation V4.9.2 &mdash;',
      'Exp&eacute;rimentation V4.9.2 + interpr&eacute;tation V4.9.3 &mdash;',
      "lab footer version");
    let newTest = replaceOne(testSource,
      'assert.match(page,/force-dynamic/);',
      'assert.doesNotMatch(page,/export\\s+const\\s+dynamic\\b/,"Next 16 cacheComponents disallows route dynamic export");',
      "Next 16 guard contract");
    if (newTest === testSource && !newTest.includes('Next 16 cacheComponents disallows route dynamic export')) {
      throw new Error("Test route guard was modified independently; review manually before applying V4.9.3");
    }
    if (!next.includes(importLine) || !next.includes('      <ScoringInterpretationV493 scenario={scenario} stage={current} scope={scope}/>')) {
      throw new Error("Partial patch detected. Stop and review V4.9.3 files.");
    }
    const patches = [
      {path:componentPath,original:source,next},
      {path:testPath,original:testSource,next:newTest},
    ];
    for (const p of patches) {
      console.log(`${p.original === p.next ? "UNCHANGED" : "PENDING"}: ${p.path}`);
    }
    if (mode === "--apply") {
      const pending = patches.filter(p => p.original !== p.next);
      if (pending.length > 0) {
        const backupDir = mkdtempSync(join(tmpdir(), "euresia-v493-backup-"));
        for (const p of pending) copyFileSync(resolve(root,p.path),join(backupDir,p.path.split("/").at(-1)));
        console.log(`OS-temp backups (outside Git): ${backupDir}`);
        try {
          for (const p of pending) writeFileSync(resolve(root,p.path),p.next,"utf8");
        } catch (err) {
          for (const p of pending) {
            try {copyFileSync(join(backupDir,p.path.split("/").at(-1)),resolve(root,p.path));} catch { /* report original error */ }
          }
          throw err;
        }
      }
      console.log("PASS: V4.9.3 integration applied, no Git/push/database actions");
    } else {
      console.log("PASS: V4.9.3 anchors validated. No files modified. Run --apply to install.");
    }
  } catch (err) {
    console.error(`FAILED: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
