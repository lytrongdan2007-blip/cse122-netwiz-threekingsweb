# NetWiz — Phase 10: Data & Session Stabilization

## Changes
- Added defensive normalization for core LocalStorage collections (`users`, `classes`, `lessons`, `assignments`, `questions`, `submissions`, `progress`, `lab`). Existing valid collections are preserved.
- Separated JSON parsing failures from LocalStorage write failures. A quota/write error while persisting a normalization patch no longer triggers a full demo-data recovery.
- Validated the active browser session against the current user record. Deleted, disabled, or invalid-role accounts are signed out; current name, email, and role are refreshed from the user record.
- Migrated older user records with missing passwords/status and assigned a default class to students without `classId`.
- Made email matching in login/registration tolerant of missing email fields in legacy records.

## Validation
- `node --check` passed for all 15 JavaScript files.
- Every local `src`/`href` resource referenced by `index.html` exists in the package.
- Browser end-to-end validation was attempted with headless Chromium but did not complete in this execution environment. WebGL, IndexedDB PDF upload/viewing, and full role workflows should be smoke-tested once on the submission computer.

## Architecture note
This remains a client-side demo using LocalStorage and IndexedDB. Browser-side session checks improve consistency but are not server-side security. Uploaded documents remain local to the browser profile that uploaded them.
