import type { AxeResults } from 'axe-core';

/**
 * Accessibility issues already found and reported (docs/accessibility.md).
 * They are accepted here so the suite fails only on NEW violations — the usual way to
 * introduce automated a11y checks into an app that is not compliant yet.
 */
export const KNOWN_VIOLATIONS = [
  {
    id: 'A11Y-001',
    rule: 'button-name',
    target: '.btn-outline-secondary',
    summary: 'Show/hide password button has no accessible name',
  },
  {
    id: 'A11Y-002',
    rule: 'label-content-name-mismatch',
    target: '#language',
    summary: 'Language button shows "EN" but its accessible name is "Select language"',
  },
  {
    id: 'A11Y-003',
    rule: 'list',
    target: '> ul',
    summary: 'Category filter lists contain elements other than <li>',
  },
] as const;

export type UnexpectedViolation = { rule: string; impact: string | null | undefined; help: string; target: string };

/** Violations (per element) that are not on the known list. */
export function unexpectedViolations(results: AxeResults): UnexpectedViolation[] {
  return results.violations.flatMap((violation) =>
    violation.nodes
      .map((node) => ({
        rule: violation.id,
        impact: violation.impact,
        help: violation.help,
        target: node.target.join(' '),
      }))
      .filter((v) => !KNOWN_VIOLATIONS.some((known) => known.rule === v.rule && v.target.includes(known.target))),
  );
}
