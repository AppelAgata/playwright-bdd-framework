# Accessibility findings (WCAG 2.1 AA)

Checked automatically with [axe-core](https://github.com/dequelabs/axe-core) in `tests/e2e/accessibility.spec.ts`
on the catalogue, sign in, registration, contact and empty cart pages (2026-12-06).

Known violations are listed in `src/a11y/knownViolations.ts`. The tests accept them and **fail only on new ones**,
so the check can run in CI today while the backlog below gets fixed. The full axe output of every run
is attached to the HTML report (`axe-results.json`).

Automated tools find roughly a third of WCAG issues. Keyboard navigation, screen reader output and zoom
still need a manual pass (planned in the manual testing project).

| ID | Impact | WCAG | Pages | Problem | Suggested fix |
|---|---|---|---|---|---|
| A11Y-001 | critical | 4.1.2 Name, Role, Value | sign in, registration | The show/hide password button contains only an icon and has no accessible name; a screen reader announces just "button". | `aria-label="Show password"`, switching to "Hide password", plus `aria-pressed`. |
| A11Y-002 | serious | 2.5.3 Label in Name | all pages | The language button shows "EN" but its accessible name is "Select language", so voice-control users saying "click EN" cannot activate it. | Include the visible text in the name, e.g. `aria-label="Select language, EN"`. |
| A11Y-003 | serious | 1.3.1 Info and Relationships | catalogue, registration | Category filter `<ul>` elements contain children other than `<li>`, so assistive technology reports wrong list sizes. | Wrap nested items in `<li>`. |

A11Y-001 also has its own test (`password visibility toggle has an accessible name`), marked `test.fail`
so it turns red, as a reminder to remove the mark, once the button gets a name.
