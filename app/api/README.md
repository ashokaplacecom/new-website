# API Documentation

This document provides a detailed overview of all public API endpoints available under the `app/api` directory of the **PlaceCom** website. Each endpoint description includes:

- **Purpose** – what the endpoint does.
- **HTTP Method(s)** – supported methods (GET, POST, etc.).
- **URL Path** – relative to the base URL.
- **Request Parameters** – query string, URL parameters, or JSON body fields.
- **Response Format** – JSON schema for successful and error responses.
- **Notes** – special behaviours, authentication, rate‑limits, etc.

---

## Health Check

- **Path:** `/api/health`
- **Method:** `GET`
- **Purpose:** Simple health endpoint used by monitoring tools to verify the service is up.
- **Request:** No parameters.
- **Response (200):**
  ```json
  {
    "status": "ok",
    "timestamp": "2026-04-06T22:57:50.000Z"
  }
  ```
- **Notes:** No authentication required.

---

## Gmail Abstraction Layer

### Send Email
- **Path:** `/api/gmail/send`
- **Method:** `POST`
- **Purpose:** Send an email via the internal Gmail wrapper.
- **Authentication:** Requires an API key (`key`) matching `process.env.API_KEY_WEB_EXTENSION` or `process.env.API_KEY_FRONTEND`.
- **Request Body (JSON):**
  | Field | Type | Required | Description |
  |-------|------|----------|-------------|
  | `to` | string | Yes | Recipient email address. |
  | `subject` | string | Yes | Email subject line. |
  | `html` | string | Yes | HTML content of the email. |
  | `fromAlias` | string | No | Optional sender alias. |
  | `key` | string | Yes | API key for authorization. |
- **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Email sent successfully via Gmail abstraction layer.",
    "details": { /* mailer library result */ }
  }
  ```
- **Error Responses:**
  - `400` – Invalid JSON or missing required fields.
  - `401` – Unauthorized (invalid API key).
  - `500` – Internal server error.

### Health Check for Gmail API
- **Path:** `/api/gmail/send`
- **Method:** `GET`
- **Purpose:** Verify the Gmail endpoint is reachable.
- **Response (200):**
  ```json
  {
    "success": true,
    "message": "Gmail Abstraction API Running. Send POST request with key, to, subject, and html payload."
  }
  ```

---

## Duperset – External Opportunities

### List Active Opportunities
- **Path:** `/api/duperset/external-opportunities`
- **Method:** `GET`
- **Purpose:** Retrieve a sorted list of currently active external opportunities.
- **Response (200):**
  ```json
  {
    "success": true,
    "opportunities": [
      {
        "id": 1,
        "title": "...",
        "deadline": "2026-05-01",
        "isRolling": false,
        "created_at": "2026-04-01T12:00:00Z"
        /* other fields defined in `Opportunity` type */
      }
    ]
  }
  ```
- **Error (500):** Generic error message.

### Submit a New Opportunity
- **Path:** `/api/duperset/external-opportunities`
- **Method:** `POST`
- **Purpose:** Create a new external opportunity entry.
- **Request:** `multipart/form-data` (supports file upload for JD).
  - **Required Fields:**
    - `submitter_email` (string)
  - **Optional Fields:** `title`, `recruiting_body`, `deadline`, `jd_link`, `isRolling` ("true"/"false"), `role`, `category`, `compensation`, `duration`, `eligibility`, `skills` (JSON array or comma‑separated), `apply_url`, `placecom_notes`, `job_description`, `eligibility_restrictions`, `apply_method`, plus work‑arrangement related fields.
  - **File Field:** `jd_file` (PDF/Doc) – see also `/api/uploads/[folder]/[filename]` for local disk upload storage (`uploads/{recruiters,feedback}/`) used by public form submissions.
- **Success Response (201):**
  ```json
  {
    "success": true,
    "message": "Opportunity submitted successfully.",
    "opportunity": { /* newly created opportunity object */ }
  }
  ```
- **Error Responses:** `400` for validation errors, `500` for server errors.

---

## Uploads Storage

- **Path:** `/api/uploads/[folder]/[filename]` (`folder` ∈ `recruiters`, `feedback`)
- **Method:** `GET`
- **Purpose:** Serve uploaded PDF/document attachments stored locally on disk under `uploads/{folder}/` (used by `/recruiters` and `/feedback` server actions).
- **Notes:** Publicly readable so email recipients (`connect.placecom@ashoka.edu.in`) can open attachment links without requiring an Ashoka session cookie.

---

## Internal Libraries (Not Public Endpoints)

The `_lib` directory contains utility modules used by the API routes:
- `cors.ts` – CORS middleware configuration.
- `mailer.ts` – Wrapper around Gmail API for sending templated emails.
- `withAuth.ts` – Higher‑order function to enforce authentication on protected routes.

These files are **not** exposed as HTTP endpoints but are imported by the route handlers above.

---

# Contributing

When adding new API routes, follow these conventions:
1. Export `GET`, `POST`, etc. as async functions returning `NextResponse.json`.
2. Validate input early and return `400` with a clear message.
3. Log errors with a consistent prefix (`[POST /api/... ]`).
4. Document the new endpoint in this README under an appropriate section.
5. Run `npm run dev` and test the endpoint with tools like `curl` or Postman.

---

*Generated on 2026‑04‑06 by Antigravity.*
