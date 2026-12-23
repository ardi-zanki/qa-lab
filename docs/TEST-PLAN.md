# Document approval test plan

**English** | [Bahasa Indonesia](TEST-PLAN.id.md)

The main risk is a request being approved with a wrong code, or a valid request being
blocked. To check this, validate the response and the saved status after every
important outcome. Create a new record for each scenario, except the retry and replay
cases, which deliberately use the same record.

| ID | Type | Steps or input | Expected result |
| --- | --- | --- | --- |
| QA-01 | Normal | Create a standard fixture and send the code `"123456"` | Create `201`, approve `200`, status `approved`, UTC timestamp filled in. The status stays the same after a GET or reload. |
| QA-02 | Negative | Create a standard fixture and send `"999999"`. Through the API, also send each fixture the valid code of the other one. | `422 INCORRECT_CODE`. GET still shows `pending` with `approvedAt: null`. The UI shows an error message and `Last attempt: Failed`. |
| QA-03 | Recovery | After QA-02, send `"123456"` on the same record | `200`, the status changes to `approved`, and the error message disappears from the UI. |
| QA-04 | Negative | Send the numeric code `42731` or the five-digit text `"42731"` to the leading-zero fixture | `400 INVALID_CODE_FORMAT`. The status and timestamp stay the same. |
| QA-05 | Edge case | Send the text `"042731"` to the leading-zero fixture | `200`, status `approved`. The same check finds `422` in legacy mode. |
| QA-06 | Replay | After QA-01, send the same code again | `409 ALREADY_APPROVED`. The original approval timestamp stays the same. |
| QA-07 | Two tabs | Open a pending request in two tabs. Approve it in the first tab, then submit a valid code from the second tab. | The API rejects the repeated approval with `409 ALREADY_APPROVED`. The second tab fetches the status again, shows `Approved` and the original timestamp, then hides the approval form. |
| QA-08 | Layout | At a 390 px viewport, create a request with an 80-character title without spaces. | The title wraps and the page is readable without horizontal scrolling. |
| QA-09 | UI validation | Type an 81-character title, then press Create request. | The warning appears only after submit, all the text stays in the input, no API request is sent, and the 80-character limit is explained. |
| QA-10 | UI validation | On a pending request, type a 7-digit code or one that contains letters. | No warning while typing. After submit, the text stays intact, the format warning appears, `Last attempt: Failed` is visible, and the document status stays `Pending`. |
| QA-11 | API contract | Send malformed JSON to the create and approve endpoints, and an unsupported fixture to the create endpoint. | Malformed JSON returns `400 INVALID_JSON`; an unsupported fixture returns `400 INVALID_REQUEST`. No request is created or approved. |
| QA-12 | API contract | Fetch a request ID that does not exist and access an unknown API route. | Both requests return `404 NOT_FOUND`. |
| QA-13 | Boundary | Create requests with a 1-character and an 80-character title, and an 80-character title with spaces around it. Try an empty title, a whitespace-only title, and an 81-character title, through the API and the UI. | Titles of 1 and 80 characters return `201`, and the spaces around a title are not saved. An empty, whitespace-only, or 81-character title returns `400 INVALID_REQUEST` in the API, and the UI blocks submission without an API request. |
| QA-14 | Concurrency | Send two valid approvals at the same time to the same request, through the API and through two browser tabs. | Exactly one `200` response and one `409 ALREADY_APPROVED`. Both tabs show the same approval time. |
| QA-15 | Attempt limit | Send three wrong codes (`999999`), then the correct code, on the same request. Wait for the lock to end, then send the correct code again. On another locked request, send two wrong codes after the lock ends, then the correct code. Repeat with codes in a wrong format, another request, and an already approved request. | The first to third wrong codes return `422`. The next submission, including the correct code, returns `429 TOO_MANY_ATTEMPTS` with `Retry-After` and the status stays `pending`. The UI shows the lock message and `Last attempt: Failed`. After the lock ends the correct code returns `200`, and two new wrong codes return `422` without locking the request again. Codes in a wrong format are not counted, other requests are not locked, and an already approved request still returns `409`. |
| QA-16 | API contract | Send `DELETE`, `PUT`, `PATCH`, or `POST` to `/api/requests/:id`, `GET` or `DELETE` to `/approve`, `GET` or `DELETE` to `/api/requests`, and `POST` and `HEAD` to `/`. | All return `405 METHOD_NOT_ALLOWED` with the correct `Allow` header. The request data does not change. |
| QA-17 | API contract | Send a valid JSON body with `Content-Type` `text/plain`, form-urlencoded, `octet-stream`, `text/json`, and `application/jsonx`, to create and approve. Also send `Application/JSON; charset=utf-8`. | The other types return `415 UNSUPPORTED_MEDIA_TYPE` and change no data. The JSON type with a `charset` parameter is accepted. |
| QA-18 | Boundary | Send a body of exactly 1024 bytes, 1025 bytes, and 1 MiB to create, and a body over 1024 bytes to approve. | 1024 bytes is accepted (`201`). Anything larger returns `413 PAYLOAD_TOO_LARGE` and changes no data. The server keeps serving later requests. |

QA-01 and QA-03 prove the main flow and recovery in the browser. QA-02 and QA-04
separate a wrong code from a wrong format. QA-05 proves that the zero is part of the
identity of the code. QA-06 makes sure that sending again does not overwrite the
approval data. QA-07 checks UI recovery after a conflict. QA-08 protects the layout when
the title reaches the maximum length. QA-09 and QA-10 check when warnings appear, which
values are kept, and how the document status is separated from the result of an approval
attempt. QA-11 and QA-12 check the responses for invalid JSON input, fixtures, IDs, and
API routes. QA-13 tests the title length on both sides of the limit. QA-14 makes sure
only one approval wins when two requests arrive at the same time. QA-15 makes sure the
six-digit code cannot be guessed without limit, and that the lock does not leak to other
requests or count format errors. QA-16 to QA-18 come from the findings of
[EXPLORATORY-001](EXPLORATORY-001.md) and protect the HTTP contract: method, content
type, and body size. The tests use a 1.5-second lock period (`APPROVAL_LOCK_MS`) so they
do not have to wait 60 seconds.

QA-01, QA-02, and QA-05 are also written with e2e in three ways, see the
[comparison](E2E-COMPARISON.md).

Every ID above is used as a prefix of the Playwright test name, for example `[QA-05]`.
The full mapping to automated tests and the Postman collection is in the
[traceability matrix](TRACEABILITY.md).

`Last attempt: Failed` is UI feedback for the most recent rejected submission. It does
not change the document status (`pending` or `approved`) and is not kept as history
after the page is reloaded.
