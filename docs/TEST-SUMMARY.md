# Test summary report

**English** | [Bahasa Indonesia](TEST-SUMMARY.id.md)

This report summarizes one test cycle on a specific build. The numbers come from a real
run on the date and build below, not from a template.

| Item | Value |
| --- | --- |
| Date | 22 December 2026, 10:30 WIB |
| Build | App code from commit `4013812`, branch `main`, with the Playwright tests updated in this cycle (see *Test effectiveness check*) |
| Environment | macOS, Node.js 26.15.1, Chromium from Playwright 1.66.1, TypeScript 7.1.2, Newman 6.2.3, e2e 0.26.1 |
| CI | The GitHub Actions run on `4013812`, before the test update, passed: `typecheck`, `check:trace`, `npm test`, `npm run test:postman`, and `npm run test:e2e` ([run](https://github.com/ardi-zanki/qa-lab/actions/runs/50961553665)). The numbers below are local and include the updated tests. |
| App mode | Fixed (main) and legacy (only to reproduce BUG-001) |
| Database | In-memory SQLite, lock period 1.5 seconds (`APPROVAL_LOCK_MS`) in the Playwright runs |

## Conclusion

Pass for the purpose of this lab. All 18 scenarios in the [test plan](TEST-PLAN.md) have
automated Playwright tests and pass in fixed mode. There are no open defects of High or Medium
severity. Five Low-severity findings remain (EXP-05 to EXP-09) and were left unfixed on
purpose; see *Defects and findings*.

## Results per suite

| Suite | Command | Total | Passed | Failed | Duration |
| --- | --- | --- | --- | --- | --- |
| Playwright API | `npm test` | 17 | 17 | 0 | part of the run below |
| Playwright UI (Chromium) | `npm test` | 9 | 9 | 0 | part of the run below |
| **Playwright total, fixed mode** | `npm test` | **26** | **26** | **0** | 6.8 s |
| Postman (Newman) | `npm run test:postman` | 11 requests, 22 assertions | 22 | 0 | 0.17 s |
| e2e, API, locator, and replayed hybrid | `npm run test:e2e` | 11 | 11 | 0 | 3.5 s |
| Playwright, legacy mode, reproduction only | `npm run test:bug` | 2 (`@leading-zero` only) | 0 | 2 (expected) | about 2 s |
| Playwright, legacy mode, full suite | `npx playwright test --config playwright.legacy.config.ts` | 26 | 24 | 2 (expected) | 9.2 s |
| e2e, legacy mode | `APPROVAL_LEGACY_BUG=1 npm run test:e2e` | 11 | 8 | 3 (expected) | 26 s |
| Type check (TypeScript) | `npm run typecheck` | Specs and configs | no errors | 0 | 0.5 s |
| Document consistency | `npm run check:trace` | 18 scenarios | 18 | 0 | under 1 s |

- No test failed unexpectedly or was skipped. The whole Playwright suite was also run with
  `--repeat-each 3`: 78 of 78 passed. The repeated and legacy runs ran in parallel with
  other suites, so their durations are higher than when run alone.
- The same 26 Playwright tests run against both app modes. The two failures in legacy mode are
  the two `@leading-zero` tests (QA-05, API and UI). This is the expected result: those tests
  reproduce BUG-001 and pass in fixed mode. The three e2e failures in legacy mode are also QA-05
  (API, locator, hybrid).
- The AI-only e2e suite (`npm run test:e2e:ai`) calls a model and is not part of this cycle or
  of CI. Its measurements are in the [comparison](E2E-COMPARISON.md).

## Coverage against requirements

Per-scenario detail is in the [traceability matrix](TRACEABILITY.md).

| User story | Scenarios | Result |
| --- | --- | --- |
| US-01 Create a request | QA-01, QA-09, QA-11, QA-13 | Pass |
| US-02 Approve with a code | QA-01, QA-05, QA-07 | Pass |
| US-03 Reject a wrong code | QA-02, QA-03, QA-04, QA-10 | Pass |
| US-04 Approve only once | QA-06, QA-07, QA-14 | Pass |
| US-05 Narrow-screen layout | QA-08 | Pass |
| US-06 API error responses | QA-11, QA-12, QA-16, QA-17, QA-18 | Pass |
| US-07 Limit code guesses | QA-15 | Pass |

Coverage per layer: 18 of 18 scenarios have a Playwright test. Five of them (QA-01, QA-02,
QA-04, QA-05, QA-06) are also checked in the Postman collection. Thirteen of the 18 scenarios
have a direct API test, and eleven have a UI test. The same five are also written
with e2e, and QA-01, QA-02, and QA-05 are written there for the UI too.

## Test effectiveness check

Passing tests do not prove that a test would notice a bug. In this cycle five small bugs were
put into temporary copies of the app, one at a time, and the Playwright suite was run against
each. Four of them went unnoticed by the earlier 25 tests, although the test plan or the API
contract already described the behavior. The tests were extended and the check was repeated.

| Seeded bug | Scenario | Before | After |
| --- | --- | --- | --- |
| The form sends a whitespace-only title to the API | QA-13 | Missed | Caught |
| The form sends an 81-character title to the API while showing the warning | QA-09 | Missed | Caught |
| The form sends a six-character code with letters to the API | QA-10 | Missed | Caught |
| The count of wrong codes does not return to zero after a lock | QA-15 | Missed | Caught |
| The request locks after four wrong codes instead of three (control) | QA-15 | Caught | Caught |

This was a manual check of five chosen bugs, not a full mutation testing run. `check:trace`
compares IDs only, so it cannot find this kind of gap.

## Defects and findings

| ID | Severity | Summary | Status |
| --- | --- | --- | --- |
| BUG-001 | High | A valid code with a leading zero is rejected in legacy mode. The defect is seeded on purpose for an investigation exercise. | Fixed. Retest passes, and legacy mode still reproduces it |
| EXP-01 | High | No limit on code attempts | Fixed (QA-15) |
| EXP-02 | Medium | `Content-Type` is not checked | Fixed (QA-17) |
| EXP-03 | Medium | No request body size limit | Fixed (QA-18) |
| EXP-04 | Low | A wrong HTTP method returns 404 instead of 405 | Fixed (QA-16) |
| EXP-05 | Low | Title length is counted in UTF-16 units | Open |
| EXP-06 | Low | The UI does not trim spaces around the code | Open |
| EXP-07 | Low | `/api/requests/001` and `/api/requests/1` point to the same resource | Open |
| EXP-08 | Low | A network failure shows the raw browser message | Open |
| EXP-09 | Low | Invalid `?request=` values are handled inconsistently | Open |

Details for EXP-01 to EXP-09 are in [EXPLORATORY-001](EXPLORATORY-001.md) and for BUG-001 in
the [bug report](BUG-001.md).

## Risks and limitations

- **One browser.** The UI is tested in Chromium only. Firefox, WebKit, and real devices are not covered.
- **No accessibility or performance testing.** There are no screen reader, contrast, or load checks.
- **The default lock period is not run automatically.** Tests use a 1.5-second lock so they stay fast.
  The 60-second default was checked by hand on this build: a locked request returned
  `429` with `Retry-After: 60`.
- **The concurrency test is a regression test.** The server reads and updates the status
  synchronously inside one Node.js process, so QA-14 protects the correct behavior but does not
  prove safety under multiple processes or a shared database.
- **No authentication.** The approval code is a fixed fixture that the UI even displays. The lab
  tests business rules, not production security.
- **The exploratory session was short and script-based.** A longer manual session would likely find more.
- **Recorded e2e steps depend on the UI.** A renamed control makes `npm run test:e2e` fail until
  the hybrid suite is recorded again.
- **Audit warnings in dev dependencies.** Newman 6.2.3 brings 20 `npm audit` warnings in its
  transitive dependencies (one of them critical). `npm audit --omit=dev` reports 0 findings. The
  tool only runs the project's own collection against `127.0.0.1`.

## How to repeat

```sh
npm ci
npx playwright install chromium
npm run check:trace
npm test
npm run test:postman
npm run test:e2e
npm run test:bug     # the two @leading-zero tests in legacy mode: both fail, as expected
npx playwright test --config playwright.legacy.config.ts   # full suite in legacy mode: 24 pass, 2 fail
```
