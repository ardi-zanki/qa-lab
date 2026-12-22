# Requirements specification

**English** | [Bahasa Indonesia](REQUIREMENTS.id.md)

This document describes the expected behavior of the document approval lab as user
stories and acceptance criteria (AC). Each AC is mapped to a scenario in the
[test plan](TEST-PLAN.md), and each scenario is mapped to an automated test in the
[traceability matrix](TRACEABILITY.md). Details are in the [API contract](API.md).

The app uses fictional data. The approval code is a fixed fixture for testing and is not
an authentication mechanism.

## US-01 Create an approval request

As a requester, I want to create a request with a document title so that the document
waits for approval.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-01.1 | A new request has status `pending` and `approvedAt` is `null`. | QA-01 |
| AC-01.2 | The title must contain 1–80 characters after leading and trailing spaces are removed. Titles of 1 and 80 characters are accepted. | QA-13 |
| AC-01.3 | An empty title, a whitespace-only title, or a title over 80 characters is rejected with `400 INVALID_REQUEST`. | QA-13 |
| AC-01.4 | The UI blocks an invalid title without calling the API. The warning appears after submit and the typed text stays intact. | QA-09, QA-13 |
| AC-01.5 | The fixture may only be `standard` or `leading-zero`. Any other value is rejected and no request is created. | QA-11 |

## US-02 Approve with a six-digit code

As an approver, I want to approve a request with a six-digit code so that the document
becomes approved.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-02.1 | The correct code changes the status to `approved` and sets `approvedAt` to a UTC time. | QA-01 |
| AC-02.2 | The status and approval time stay the same after a `GET` or a page reload. | QA-01 |
| AC-02.3 | The code is compared as text. A leading zero is part of the code, so `042731` is valid. | QA-05 |
| AC-02.4 | After approval, the UI shows `Approved` and the time in WIB, and hides the approval form. | QA-01, QA-07 |

## US-03 Reject a wrong code

As a document owner, I want a wrong code to be rejected without changing the document so
that the document is not approved by mistake.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-03.1 | A wrong code in a valid format returns `422 INCORRECT_CODE`. The status stays `pending` and `approvedAt` stays `null`. | QA-02 |
| AC-03.2 | A code that is not a string of six ASCII digits (a number, five or seven digits, letters, full-width digits, a trailing newline) returns `400 INVALID_CODE_FORMAT` and changes no data. | QA-04, QA-10 |
| AC-03.3 | After a rejection, the user can send the correct code on the same request. The error message disappears after success. | QA-03 |
| AC-03.4 | The UI shows `Last attempt: Failed` for the most recent rejected submission. This marker does not change the document status and is not kept after the page is reloaded. | QA-02, QA-10 |

## US-04 Approval happens only once

As an auditor, I want a request to be approved only once so that the original approval
time does not change.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-04.1 | Sending a valid code to an already approved request returns `409 ALREADY_APPROVED`. The original approval time does not change. | QA-06 |
| AC-04.2 | If two valid approvals arrive at the same time, exactly one succeeds (`200`) and one is rejected (`409`). | QA-14 |
| AC-04.3 | A tab that shows stale data fetches the status again after receiving `409` and shows the original approval time. | QA-07 |

## US-05 The display stays readable

As a user on a small screen, I want a long title to stay readable so that the page does
not scroll sideways.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-05.1 | At a width of 390 px, an 80-character title without spaces wraps and the page has no horizontal scroll. | QA-08 |

## US-06 Consistent API error responses

As an API consumer, I want every error to use the same shape and codes so that clients
can handle them automatically.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-06.1 | All errors use the shape `{"error":{"code","message"}}`. | QA-11, QA-12 |
| AC-06.2 | A malformed JSON body returns `400 INVALID_JSON` and changes no data. | QA-11 |
| AC-06.3 | A request ID that does not exist and an unknown API route return `404 NOT_FOUND`. | QA-12 |
| AC-06.4 | An HTTP method that does not match the route returns `405 METHOD_NOT_ALLOWED` with an `Allow` header, and changes no data. | QA-16 |
| AC-06.5 | A request body that is not `application/json` returns `415 UNSUPPORTED_MEDIA_TYPE`. | QA-17 |
| AC-06.6 | A request body over 1024 bytes returns `413 PAYLOAD_TOO_LARGE`. A body of exactly 1024 bytes is accepted. | QA-18 |

## US-07 Limit code guesses

As a document owner, I want the number of code guesses to be limited so that the
six-digit code cannot be guessed by trying one after another.

| AC | Criterion | Scenario |
| --- | --- | --- |
| AC-07.1 | After three wrong codes in a row on one request, that request is locked for 60 seconds. The third wrong code still returns `422`. | QA-15 |
| AC-07.2 | While it is locked, every code submission, including the correct one, returns `429 TOO_MANY_ATTEMPTS` with a `Retry-After` header. The status stays `pending`, and the submission does not extend the lock. | QA-15 |
| AC-07.3 | After the lock ends, the correct code approves the request, and the count of wrong codes starts again from zero. | QA-15 |
| AC-07.4 | Codes in a wrong format (`400`) are not counted. The lock applies only to the request concerned, and an already approved request still returns `409`. | QA-15 |
| AC-07.5 | The UI shows the lock message with the remaining time and `Last attempt: Failed`, without changing the document status. | QA-15 |

## Out of scope

Authentication and authorization, identity verification, electronic signatures, real
documents, and multi-user access are not modeled. The lab only tests the business rules
of approval with a code.
