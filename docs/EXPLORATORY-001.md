# EXPLORATORY-001 API and input robustness in the approval flow

**English** | [Bahasa Indonesia](EXPLORATORY-001.id.md)

Notes from an exploratory testing session. The structured scenarios in the
[test plan](TEST-PLAN.md) check behavior that was already anticipated. This session
looks for what was not.

## Charter

> **Explore** the document approval API and UI
> **with** unusual input (HTTP methods, Content-Type, body size, IDs, Unicode titles,
> repeated codes) and unusual interaction (double click, the Enter key, broken URL
> parameters)
> **to discover** behavior that is not in the specification, basic security risks, and
> misleading messages.

## Session details

| Item | Value |
| --- | --- |
| Date | 17 December 2026 |
| Time | 08:30:13 to 08:30:48 WIB |
| Actual duration | About 35 seconds of execution time, plus writing these notes |
| Build | commit `8f9aed1`, fixed mode, in-memory database, port 4176 |
| Environment | macOS, Node.js 24.24.0, Chromium from Playwright 1.66.0 |
| Tools | `curl` for API probes, a one-off Playwright script for UI probes |
| Approach | Sequential probes in three groups: API (25 requests), large bodies and 501 code attempts, UI (13 scenarios) |

This session was deliberately short and entirely script-based. It is not a substitute for
a longer manual exploration (see *Not covered*).

## Findings

The *Steps and evidence* column describes the behavior at commit `8f9aed1`, when the
session took place. The *Status* column shows the fix applied afterwards.

Severity: **High** (risk to the main purpose of the app), **Medium** (API behavior that
departs from common practice or carries an operational risk), **Low** (convenience,
message, or consistency).

| ID | Severity | Finding | Steps and evidence | Status |
| --- | --- | --- | --- | --- |
| EXP-01 | High | There is no limit on code attempts. A six-digit code has only one million possibilities, so it can be guessed by brute force. | Send 500 wrong codes in a row to the same request: all return `422`. Then send the correct code: `200`, the request is approved. | Fixed: QA-15 |
| EXP-02 | Medium | `Content-Type` is not checked. | `POST /api/requests` with `text/plain` and with no header at all: both return `201`. A form-style body (`title=D&fixture=standard`) returns `400 INVALID_JSON`, not `415`. | Fixed: QA-17 |
| EXP-03 | Medium | There is no limit on body size. The server reads the whole body into memory before validating. | A 50 MB body containing a long title: the `400` response only appears after the body is read and parsed. Afterwards the server process memory (RSS) reaches about 270 MB. | Fixed: QA-18 |
| EXP-04 | Low | A wrong HTTP method returns `404 NOT_FOUND` with the message "Request not found.", not `405` with an `Allow` header. | `DELETE /api/requests/1`, `PUT /api/requests/1`, `GET /api/requests/1/approve`, `POST /` and `HEAD /` all return `404`. | Fixed: QA-16 |
| EXP-05 | Low | Title length is counted in UTF-16 units, not visible characters. The "80 characters" message is misleading for emoji. | A 41-emoji title is rejected (`400` in the API, the 80-character message in the UI). A 40-emoji title is accepted. | Open |
| EXP-06 | Low | The UI trims spaces from the title but not from the code. A code pasted with spaces is rejected. | Enter `" 123456"` or `"123456 "`: the UI shows "Enter exactly six digits (0-9)." The title `"   spaced   "` is saved as `spaced`. | Open |
| EXP-07 | Low | One resource has more than one URL. | `GET /api/requests/001` returns request 1. `GET /api/requests/1/` (trailing slash) returns `404`. | Open |
| EXP-08 | Low | A network failure shows the raw browser text. | Drop the connection during Create request: the UI shows "Failed to fetch". | Open |
| EXP-09 | Low | Invalid `?request=` parameters are handled inconsistently. | `abc`, `1.5`, and `-1` are ignored without a message. `0` and `999999` show "Request not found." | Open |

## What behaved correctly

- **XSS.** The title `<img src=x onerror=alert(1)>` is displayed as text. No `img`
  element is inserted and no dialog appears.
- **Double click.** Double-clicking **Approve document** sends only one request. The
  button is disabled while the request is running.
- **Mass assignment.** Extra fields such as `status: "approved"` and `approvedAt` in the
  create body are ignored. The request stays `pending`.
- **Data types.** A numeric title, a `null` body, and an array body return
  `400 INVALID_REQUEST`. A `null` code and a `null` body on approve return
  `400 INVALID_CODE_FORMAT`.
- **Extreme IDs.** An ID with 20 digits and `9007199254740993` return `404`, not `500`.
- **The Enter key.** Pressing Enter submits both the create form and the approval form.

## Not covered

- Manual exploration with human eyes: visual impressions, confusing flows, ambiguous text.
- Accessibility (screen reader, full keyboard navigation, contrast).
- Browsers other than Chromium, and real devices.
- Behavior when the database file is shared by two processes, or when the disk is full.
- Performance and load testing.

## Follow-up

EXP-01 to EXP-04 were turned into structured scenarios so they no longer depend on this
session, then fixed and retested: EXP-01 became QA-15, EXP-04 became QA-16, EXP-02
became QA-17, and EXP-03 became QA-18. EXP-05 to EXP-09 are product decisions or small
fixes. They are all recorded here and were deliberately left unchanged in this session.
