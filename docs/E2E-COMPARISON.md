# Locator, hybrid, and AI-driven tests compared

**English** | [Bahasa Indonesia](E2E-COMPARISON.id.md)

The same three scenarios from the [test plan](TEST-PLAN.md) (QA-01, QA-02, QA-05), written
three ways with [e2e](https://e2e.com/) and measured on the same build. Playwright stays the
main regression suite of this project; this is an experiment next to it.

| Mode | Actions | Checks | Model | File |
| --- | --- | --- | --- | --- |
| 1. Locator | locators | `expect` | none | [locator.e2e.ts](../tests-e2e/locator.e2e.ts) |
| 2. Hybrid | locators for setup, `agent.act` to approve | `expect` | first run, then replayed | [hybrid.e2e.ts](../tests-e2e/hybrid.e2e.ts) |
| 3. AI | `agent.act` | `agent.assert` | every run | [ai.e2e.ts](../tests-e2e/ai.e2e.ts) |

## Setup

Measured on 22 December 2026: macOS, Node.js 26.15.1, e2e 0.26.1, `@e2e-dev/acp` 0.1.5 with
`@agentclientprotocol/claude-agent-acp` 0.119.0, model alias `sonnet` through a Claude Code
login, one worker, in-memory database.

## Results

### Stability, ten runs of each scenario

| Mode | Passed | Total time | Model calls | Cost reported by e2e |
| --- | --- | --- | --- | --- |
| Locator | 30/30 | 9 s | 0 | $0 |
| Hybrid, replayed (`--strict-cache`) | 30/30 | 16 s | 0 | $0 |
| AI (`--no-cache`) | 30/30 | 8 min 57 s | 90 | $1.63 (3.8M tokens, 93% cached) |

The cost is the estimate e2e prints. With a subscription login it counts against the plan's
usage instead of being billed per run.

Recording the hybrid suite the first time took 30 s, 3 model calls, and $0.09.

### Detecting BUG-001 (`APPROVAL_LEGACY_BUG=1`)

| Mode | QA-05 runs that passed | How the failure is reported |
| --- | --- | --- |
| Locator | 0/1 | `ASSERTION_FAILED` on the status |
| Hybrid, replayed with `--strict-cache` | 0/1 | `REPLAY_STALE` (end state does not match) |
| Hybrid, replay with agent take-over | 0/1 | `agent.act failed`, with the agent's description |
| Hybrid, live | 0/5 | `agent.act failed` |
| AI, live | 0/5 | `agent.act failed` |

No run passed. In the agent's reports it entered the code it was given, saw the rejection,
and stopped; it did not switch to the other fixture or another code.

In modes 2 and 3 the failure was raised by `agent.act`, so `agent.assert` never ran. A
separate temporary probe checked the judge: with the request still pending, it was asked to
confirm that the status is `Approved`. It rejected the claim 5 out of 5 times.

### Changing the button text

"Approve document" was renamed to "Confirm approval", with no change in behaviour.

| Mode | Result | Time |
| --- | --- | --- |
| Locator | 0/3, `LOCATOR_NOT_FOUND` | 17 s |
| Hybrid with `--strict-cache` | 0/3, `REPLAY_STALE` (target not found) | 45 s |
| Hybrid, agent take-over allowed | 3/3, then 3/3 replayed with the new recording | 68 s, then 3 s |
| AI | 3/3 | 57 s |

## What I take from this

- **Locators are the release gate.** Fast, free, and the failure message points at the cause.
- **Hybrid with `--strict-cache` behaves like a locator test in CI.** A real bug and a harmless
  rename both show up as `REPLAY_STALE`, so someone has to look before deciding which it is.
- **Agent take-over is convenient and needs review.** It absorbed the rename without being
  asked. The changed file in `.e2e/cache/` is the only record of it, so review it like code.
- **AI-only tests survived the rename but cost the most.** They suit smoke checks and
  exploration better than a gate on every commit.
- **An agent can spend attempts.** In one take-over run it pressed the approve button twice
  after a rejection. This app locks a request after three wrong codes (QA-15), so agent
  retries can change the state under test.

## Limits of this experiment

- One small app with clear labels, and the demo code is printed on screen. Both make the
  agent's job easy.
- One model, one machine, one day. Ten repetitions do not show long-term flakiness.
- Detection was run once for the locator and the replay rows, five times for the live rows.
- Only one kind of UI change was tried.
- The judge probe used one obviously false claim. It says nothing about subtle errors, such
  as a wrong approval time.
- One live `agent.act` call took 190 s where similar calls took 6 to 11 s. The cause was not
  investigated.
- e2e is before version 1.0, and its API can change between minor releases.

## Run it

```sh
npm ci
npx playwright install chromium
npm run test:e2e                          # API tests, modes 1 and 2 (replay only), no model
npm run test:e2e:ai                       # mode 3, needs a Claude Code login
npm run test:e2e:record                   # record mode 2 again after a UI change
APPROVAL_LEGACY_BUG=1 npm run test:e2e    # expected: the three QA-05 tests fail
```

The npm scripts turn e2e's usage telemetry off. CI runs `npm run test:e2e` only, so it needs
no model credential.
