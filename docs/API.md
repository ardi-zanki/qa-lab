# Approval API contract

**English** | [Bahasa Indonesia](API.id.md)

The app runs on localhost and uses fictional data. The approval code is a fixed fixture
for testing. The lab models business rules; the app provides no identity verification
or production authentication.

Allowed methods: `POST /api/requests`, `GET /api/requests/:id`, and
`POST /api/requests/:id/approve`. Page assets accept only `GET`. The body of a `POST`
request must be JSON with `Content-Type: application/json` and at most 1024 bytes. The
`Content-Type` and size checks run before the JSON is read.

All API responses use JSON. The error response shape is:
`{"error":{"code":"ERROR_CODE","message":"A human-readable message."}}`.

| Request | Input | Success response |
| --- | --- | --- |
| `POST /api/requests` | `{"title":"Sample document","fixture":"standard"}`. The title must contain 1–80 characters after leading and trailing spaces are removed. The fixture must be `standard` or `leading-zero`. | `201` with a request in `pending` status |
| `GET /api/requests/:id` | The ID from the create response | `200` with the current status and approval time |
| `POST /api/requests/:id/approve` | `{"code":"123456"}`. The code must be a string of six ASCII digits. | `200` with status `approved` and a UTC approval time |

The standard fixture uses `123456`; the leading-zero fixture uses `042731`.
Compare the code as text. A leading zero is a valid digit and part of the code.

A request response contains `id` (integer), `title`, `fixture`, `status`
(`pending` or `approved`), and `approvedAt` (an ISO UTC time or `null`).

| Status | Error code | Condition |
| --- | --- | --- |
| 400 | `INVALID_JSON` | The request body is not valid JSON |
| 400 | `INVALID_REQUEST` | The title or fixture is invalid |
| 400 | `INVALID_CODE_FORMAT` | The code is missing, a number, or does not meet the six-digit rule |
| 404 | `NOT_FOUND` | The request or route was not found |
| 405 | `METHOD_NOT_ALLOWED` | The HTTP method does not match the route. The `Allow` header lists the permitted method. |
| 409 | `ALREADY_APPROVED` | A code in a valid format was sent for a request that is already approved |
| 413 | `PAYLOAD_TOO_LARGE` | The request body is larger than 1024 bytes |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | `Content-Type` is not `application/json` (parameters such as `charset` are allowed) |
| 422 | `INCORRECT_CODE` | A code in a valid format does not match a request that is still pending |
| 429 | `TOO_MANY_ATTEMPTS` | The request is locked after three wrong codes in a row. The response carries a `Retry-After` header (seconds). |

Attempt limit: every wrong code in a valid format (`422`) counts against that request.
On the third wrong code the request is locked for 60 seconds (`APPROVAL_LOCK_MS`, in
milliseconds, changes this duration). While it is locked, every code submission,
including the correct one, returns `429` and neither adds to the count nor extends the
lock. When the lock ends, the count starts again from zero. Codes in a wrong format
(`400`) are not counted. The lock applies per request, and an already approved request
still returns `409`.

A rejected approval changes neither the status nor the time. Sending the code again does
not change the original approval time. The approval step updates both fields in a single
SQLite statement.
