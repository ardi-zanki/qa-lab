// Verifies that the requirements, the test plan, the Playwright test titles, and
// the traceability matrix (in both languages) refer to the same set of QA-xx scenario IDs.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const rowIds = text => new Set([...text.matchAll(/^\| (QA-\d+) \|/gm)].map(match => match[1]));

const planIds = rowIds(read('docs/TEST-PLAN.md'));
const matrixIds = rowIds(read('docs/TRACEABILITY.md'));
const requirementIds = new Set([...read('docs/REQUIREMENTS.md').matchAll(/\bQA-\d+\b/g)].map(match => match[0]));

const testIds = new Set();
const testsDir = fileURLToPath(new URL('tests/', root));
for (const file of readdirSync(testsDir).filter(name => name.endsWith('.spec.ts'))) {
  const source = readFileSync(`${testsDir}${file}`, 'utf8');
  for (const [, title] of source.matchAll(/^test\('((?:[^'\\]|\\.)*)'/gm)) {
    const ids = [...title.matchAll(/\[(QA-\d+)\]/g)].map(match => match[1]);
    if (ids.length === 0) console.error(`Test has no QA ID: ${file}: ${title}`);
    ids.forEach(id => testIds.add(id));
    if (ids.length === 0) process.exitCode = 1;
  }
}

const problems = [];
for (const id of planIds) {
  if (!testIds.has(id)) problems.push(`${id} is in the test plan but no test uses it.`);
  if (!matrixIds.has(id)) problems.push(`${id} is in the test plan but missing from TRACEABILITY.md.`);
}
for (const id of planIds) {
  if (!requirementIds.has(id)) problems.push(`${id} is in the test plan but no requirement in REQUIREMENTS.md refers to it.`);
}
for (const id of requirementIds) {
  if (!planIds.has(id)) problems.push(`${id} is referenced in REQUIREMENTS.md but missing from the test plan.`);
}
for (const id of testIds) {
  if (!planIds.has(id)) problems.push(`${id} is used by a test but missing from the test plan.`);
}
for (const id of matrixIds) {
  if (!planIds.has(id)) problems.push(`${id} is in TRACEABILITY.md but missing from the test plan.`);
}

// The English and Indonesian versions of each document must mention the same IDs.
const idPattern = /\b(?:QA|EXP|US|AC|BUG)-\d+(?:\.\d+)?\b/g;
for (const name of ['API', 'BUG-001', 'EXPLORATORY-001', 'REQUIREMENTS', 'TEST-PLAN', 'TRACEABILITY', 'TEST-SUMMARY', 'E2E-COMPARISON']) {
  const english = new Set(read(`docs/${name}.md`).match(idPattern));
  const indonesian = new Set(read(`docs/${name}.id.md`).match(idPattern));
  for (const id of english) {
    if (!indonesian.has(id)) problems.push(`${id} is in docs/${name}.md but missing from docs/${name}.id.md.`);
  }
  for (const id of indonesian) {
    if (!english.has(id)) problems.push(`${id} is in docs/${name}.id.md but missing from docs/${name}.md.`);
  }
}

if (problems.length > 0 || process.exitCode) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`Traceability OK: ${planIds.size} scenarios, each linked to a requirement, a test, and the matrix.`);
