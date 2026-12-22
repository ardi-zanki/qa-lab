// Verifies that the requirements, the test plan, the Playwright test titles, and
// the traceability matrix (in both languages) refer to the same set of QA-xx scenario IDs.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const rowIds = text => new Set([...text.matchAll(/^\| (QA-\d+) \|/gm)].map(match => match[1]));

const planIds = rowIds(read('docs/TEST-PLAN.md'));
const matrixIds = rowIds(read('docs/TRACEABILITY.md').split('## e2e comparison tests')[0]);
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

// The e2e suites repeat a few scenarios for comparison. They do not count as coverage,
// but their IDs must exist in the plan and be listed in the matrix.
const e2eIds = new Set();
const e2eDir = fileURLToPath(new URL('tests-e2e/', root));
for (const file of readdirSync(e2eDir).filter(name => name.endsWith('.e2e.ts'))) {
  const source = readFileSync(`${e2eDir}${file}`, 'utf8');
  for (const [, title] of source.matchAll(/^test\('((?:[^'\\]|\\.)*)'/gm)) {
    const ids = [...title.matchAll(/\[(QA-\d+)\]/g)].map(match => match[1]);
    if (ids.length === 0) console.error(`Test has no QA ID: ${file}: ${title}`);
    ids.forEach(id => e2eIds.add(id));
    if (ids.length === 0) process.exitCode = 1;
  }
}
const matrixText = read('docs/TRACEABILITY.md');
const e2eMatrixIds = new Set(
  [...matrixText.slice(matrixText.indexOf('## e2e comparison tests')).matchAll(/^\| (QA-\d+) \|/gm)].map(match => match[1]),
);

const problems = [];
for (const id of e2eIds) {
  if (!planIds.has(id)) problems.push(`${id} is used by an e2e test but missing from the test plan.`);
  if (!e2eMatrixIds.has(id)) problems.push(`${id} has an e2e test but is missing from the e2e table in TRACEABILITY.md.`);
}
for (const id of e2eMatrixIds) {
  if (!e2eIds.has(id)) problems.push(`${id} is in the e2e table in TRACEABILITY.md but no e2e test uses it.`);
}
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
