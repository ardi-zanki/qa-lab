# Document Approval QA Lab

**English** | [Bahasa Indonesia](README.id.md)

[![QA checks](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml/badge.svg?branch=main)](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml)

A personal QA portfolio project. It tests a small document approval flow in which a
request moves from `pending` to `approved` once the correct six-digit code is submitted.
The application is deliberately small so the testing work is the point: risk analysis,
test design, API and browser automation, defect investigation, and a measured comparison with
AI-driven testing.

All data and codes are synthetic fixtures. The app does not handle real documents,
verify identity, or create electronic signatures.

**Results at a glance** ([test summary report](docs/TEST-SUMMARY.md)):

- 18 test scenarios, all automated with Playwright: 26 API and browser tests, all passing.
- 22 of 22 Postman assertions passing through Newman.
- [Locator, hybrid, and AI-driven tests compared](docs/E2E-COMPARISON.md) on three scenarios:
  each approach passed 30 of 30 repeated runs and caught the seeded defect.
- [Exploratory testing](docs/EXPLORATORY-001.md) raised 9 findings: 4 fixed and covered by
  tests, 5 low-severity ones still open.
- 1 seeded defect ([BUG-001](docs/BUG-001.md)) reproduced, traced to its root cause, and retested.

**Stack:** Node.js 26 (`node:sqlite`), SQLite, plain HTML/CSS/JavaScript,
Playwright Test (TypeScript), e2e, Postman, GitHub Actions.

![Document Approval QA Lab with the request creation form](docs/images/app-preview.png)

## What this project demonstrates

| Skill | Evidence |
| --- | --- |
| Requirements analysis | [User stories with acceptance criteria](docs/REQUIREMENTS.md), each criterion mapped to a test scenario |
| Risk-based test design | [Test plan](docs/TEST-PLAN.md) with 18 scenarios (normal, negative, recovery, edge, replay, multi-tab, layout, boundaries, concurrency, attempt limit, HTTP contract) and a [traceability matrix](docs/TRACEABILITY.md) linking each `QA-xx` ID to its automated tests |
| API testing | [API contract](docs/API.md), Playwright API tests, [e2e API tests](tests-e2e/api.e2e.ts), and a [Postman collection](postman/Document-Approval-QA.postman_collection.json) with assertions on status, error codes, and persisted state |
| UI automation | Playwright browser tests for the approval flow, form validation, two-tab conflicts, and a 390 px layout |
| Test reporting | [Test summary report](docs/TEST-SUMMARY.md) ([Bahasa Indonesia](docs/TEST-SUMMARY.id.md)): results per suite, coverage per user story, defects, residual risks, and known limits |
| Exploratory testing | [Session note EXPLORATORY-001](docs/EXPLORATORY-001.md): charter, timing, and nine findings with severity, including a missing attempt limit on the approval code that is now fixed and covered by QA-15, plus three API-contract findings fixed under QA-16 to QA-18 |
| Defect investigation | [BUG-001](docs/BUG-001.md): a leading-zero code is rejected. The write-up uses a Playwright trace to separate a UI problem from a server problem |
| AI-assisted testing | [Locator, hybrid, and AI-driven tests compared](docs/E2E-COMPARISON.md) with e2e: stability, bug detection, resilience to a UI change, and cost |
| CI | GitHub Actions runs type and traceability checks, the Playwright suite, the Postman collection (via Newman), and the e2e API, locator, and replayed hybrid tests on every push |

## Case study: code `042731`

The legacy mode contains a **seeded defect** (switched on with `APPROVAL_LEGACY_BUG=1`).
I added it on purpose so the investigation can be reproduced by anyone, and the report
treats it as an exercise, not as a bug found in production.

1. **Risk.** A valid code must approve the request. A wrong code must leave it `pending`.
2. **Symptom.** In legacy mode the valid code `042731` returns `422 INCORRECT_CODE`.
3. **Evidence.** The Playwright trace shows the UI sends the code as a string and gets `422`.
   A direct API test returns the same response, so the fault is on the server.
4. **Root cause.** The server converts the code to a number, which drops the leading zero.
5. **Fix and regression.** The server compares the code as a six-digit string.
   `npm test` covers valid and invalid codes, status after reload, repeated approval,
   two-tab consistency, and a long title on a narrow screen.

![Playwright trace showing HTTP 422 for code 042731 in legacy mode](docs/images/leading-zero-trace.png)

The request body in the same trace, with the leading zero intact:

![Network panel of the trace showing the request body with code "042731" as a string](docs/images/leading-zero-payload.png)

## Run it

Requires Node.js 26 or later.

```sh
npm ci
npx playwright install chromium
npm start            # app at http://127.0.0.1:4173
npm test             # Playwright API and browser tests (fixed mode)
npm run typecheck    # type-checks the Playwright specs and configs (TypeScript)
npm run check:trace  # checks that test plan, test titles and traceability matrix agree
npm run test:postman # runs the Postman collection with Newman against a temporary app instance
npm run test:bug     # reproduces BUG-001 in legacy mode; two tests are expected to fail
npm run test:e2e     # e2e API, locator, and replayed hybrid tests; no model needed
npm run test:e2e:ai  # e2e AI-only tests; needs a Claude Code login and uses its quota
npm run report       # open the HTML report
```

To try the flow by hand, create a request, choose **Standard code** (`123456`) or
**Code with leading zero** (`042731`), and approve it. For the Postman collection,
import it while the app is running and use the Collection Runner from start to finish,
or run `npm run test:postman` to do the same from the command line. CI runs that command
and uploads a JUnit report.

To check the state saved by a manual run, query the SQLite file from the project folder and
match the ID with the `POST /api/requests` response:

```sh
sqlite3 -header -column var/approval.sqlite \
  'SELECT id, fixture, status, approved_at FROM approval_requests ORDER BY id;'
```

## Repository layout

| Path | Contents |
| --- | --- |
| `app/` | Node HTTP server and the browser UI |
| `tests/` | Playwright API and browser specs in TypeScript, with shared API types. This is the main regression suite |
| `tests-e2e/`, `e2e.config.ts` | Tests written with the e2e tool: five API scenarios, and three UI scenarios in three modes (locator, hybrid, AI) for [comparison](docs/E2E-COMPARISON.md); recordings for replay are in `.e2e/cache/` |
| `postman/` | Postman collection |
| `scripts/` | Traceability check and the helper that runs the collection with Newman |
| `docs/` | Requirements (user stories and acceptance criteria), test plan, traceability matrix, exploratory session note, test summary report, test approach comparison, API contract, bug report, screenshots |
| `.github/workflows/qa.yml` | CI pipeline |

Every document in `docs/` is available in English and in Indonesian (`*.id.md`). The
application, test code, and test names are in English.

## License

MIT. See [LICENSE](LICENSE).
