# Traceability matrix

**English** | [Bahasa Indonesia](TRACEABILITY.id.md)

This matrix links the requirements in the [specification](REQUIREMENTS.md), the scenarios
in the [test plan](TEST-PLAN.md), and the automated tests that check them. The scenario
ID (`QA-xx`) is used as a prefix of the Playwright test name, so
`npx playwright test --grep "QA-05"` runs all the tests for that scenario.

`npm run check:trace` checks that this matrix stays in sync: every ID in the test plan
has at least one Playwright test, one row in this table, and one reference from the
requirements specification. No test or reference may use an ID that is not in the plan.
It also checks that the English and Indonesian versions of each document mention the same
IDs. CI runs that check before the tests.

| ID | Scenario | API test (`tests/approval.api.spec.ts`) | UI test (`tests/approval.web.spec.ts`) | Postman |
| --- | --- | --- | --- | --- |
| QA-01 | Normal flow: a valid code approves the request | valid code approves a request and persists the timestamp | approves a request and shows the saved state after reload | Approve with the correct standard code |
| QA-02 | A wrong code is rejected, status stays pending | rejects a wrong six-digit code without changing the request | shows an error for a wrong code and lets the user retry | Reject incorrect code |
| QA-03 | Recovery after a wrong code | | shows an error for a wrong code and lets the user retry | |
| QA-04 | A wrong code format is rejected | rejects truncated and numeric codes | | Reject a numeric code |
| QA-05 | A code with a leading zero is accepted | a leading zero remains part of a valid approval code | approves a document whose code starts with zero | Accept a valid code with a leading zero |
| QA-06 | Sending again does not overwrite data | duplicate approval preserves the original timestamp | | Reject duplicate approval |
| QA-07 | Two tabs: the stale tab syncs itself | | refreshes a stale approval in a second tab without changing the timestamp; synchronizes two tabs after simultaneous approval attempts | |
| QA-08 | An 80-character title on a 390 px screen | | validates an overlong title and wraps an 80-character title on a narrow screen | |
| QA-09 | Title validation in the UI | | validates an overlong title and wraps an 80-character title on a narrow screen | |
| QA-10 | Code validation in the UI | | shows an error for a wrong code and lets the user retry | |
| QA-11 | Malformed JSON and unsupported fixture | rejects malformed JSON and unsupported fixtures | | |
| QA-12 | Unknown IDs and routes | returns not found for unknown requests and routes | | |
| QA-13 | Title length boundaries | accepts titles at the minimum and maximum lengths; rejects empty, whitespace-only, and overlong titles | blocks empty and whitespace-only titles in the form; creates a request with a one-character title | |
| QA-14 | Two simultaneous approvals | allows only one of two simultaneous approvals | synchronizes two tabs after simultaneous approval attempts | |
| QA-15 | Attempt limit and 429 lock | locks a request after three wrong codes and unlocks it after the lock period; counts only wrong codes of valid format, and only for the same request; starts counting from zero again after a lock ends; an already approved request reports 409, not 429 | shows a lock message after three wrong codes and recovers when the lock ends | |
| QA-16 | HTTP method does not match (405) | answers 405 with an Allow header when the method does not match the route | | |
| QA-17 | Content-Type other than JSON (415) | accepts only application/json request bodies | | |
| QA-18 | Body over 1024 bytes (413) | rejects request bodies larger than 1024 bytes | | |

An empty cell means the scenario is not checked at that layer. For example, QA-03 is
deliberately tested only in the UI, because what is checked is that the error message
disappears.

## e2e comparison tests

Some scenarios are also written with e2e: [API](../tests-e2e/api.e2e.ts), [locator](../tests-e2e/locator.e2e.ts), [hybrid](../tests-e2e/hybrid.e2e.ts), [AI](../tests-e2e/ai.e2e.ts). The API file covers the same five
scenarios as the Postman collection. The other three files compare three ways of driving
the UI (see the [comparison](E2E-COMPARISON.md)). None of them replace the Playwright tests
above. CI runs all of them except the AI-only ones. `npm run check:trace` checks that the IDs
in this table match the test titles.

| ID | Scenario | API | Locator | Hybrid | AI |
| --- | --- | --- | --- | --- | --- |
| QA-01 | A valid code approves the request | yes | yes | yes | yes |
| QA-02 | A wrong code leaves the request pending | yes | yes | yes | yes |
| QA-04 | A wrong code format is rejected | yes | | | |
| QA-05 | A code with a leading zero is accepted | yes | yes | yes | yes |
| QA-06 | Sending again does not overwrite data | yes | | | |
