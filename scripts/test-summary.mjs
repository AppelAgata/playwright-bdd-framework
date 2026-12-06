// Turns a Playwright JSON report into a Markdown summary: totals, flaky tests and failures.
// In GitHub Actions it is written to the job summary; locally it is printed.
// Usage: node scripts/test-summary.mjs results.json
import { appendFileSync, readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(process.argv[2] ?? 'results.json', 'utf8'));

const tests = [];
const walk = (suite, path) => {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      tests.push({ title: [...path, spec.title].filter(Boolean).join(' › '), project: test.projectName, status: test.status });
    }
  }
  for (const child of suite.suites ?? []) walk(child, [...path, child.title]);
};
for (const suite of report.suites) walk(suite, []);

const { expected = 0, unexpected = 0, flaky = 0, skipped = 0 } = report.stats;
const list = (status) =>
  tests
    .filter((t) => t.status === status)
    .map((t) => `- \`${t.project}\` ${t.title}`)
    .join('\n');

let md = `## Test results\n\n| ✅ passed | ❌ failed | ⚠️ flaky | ⏭️ skipped |\n|---|---|---|---|\n| ${expected} | ${unexpected} | ${flaky} | ${skipped} |\n`;
if (flaky) {
  md += `\n### ⚠️ Flaky tests (failed first, passed on retry)\n\nInvestigate these: a retry hides the problem, it does not fix it.\n\n${list('flaky')}\n`;
}
if (unexpected) md += `\n### ❌ Failed tests\n\n${list('unexpected')}\n`;

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
else console.log(md);
