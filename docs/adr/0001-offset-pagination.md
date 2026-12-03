# 0001: Offset Pagination with a Tie-Break Sort

Status: Accepted, 2026-11-29

## Context

The public catalog (`GET /courses`) and several teacher and admin lists need predictable
pagination with filters. The result set changes over time as new courses and cohorts are
created, so pages must stay stable enough for a user to click through them without seeing
duplicated or skipped rows.

## Options Considered

1. Offset pagination (`page`, `pageSize`, `ORDER BY createdAt DESC, id DESC`, `total`,
   `totalPages`).
2. Cursor pagination (opaque cursor encoding the last seen `createdAt` and `id`).

Cursor pagination avoids the classic offset problem where a row inserted or deleted before the
current page shifts every following page by one, and it scales better on very large tables
because it does not require counting or skipping rows. It was rejected here because the client
needs page numbers in the URL (`?page=2&level=BEGINNER`) for direct navigation and because the
dataset size in this project (tens of thousands of rows at most) makes the cost of `COUNT(*)`
negligible.

## Decision

Use offset pagination everywhere, with `ORDER BY createdAt DESC, id DESC` as a mandatory
tie-break so that rows with an identical `createdAt` never duplicate or disappear across pages.

## Consequences

- Pros: simple to implement, matches the page-number UI the client needs, one consistent
  pattern across all list endpoints.
- Cons: a page can still shift by one row if something is inserted or deleted between two
  requests to the same page; `total`/`totalPages` cost an extra `COUNT(*)` query per request.

## Revisit Condition

Revisit if a list endpoint needs to support infinite scroll on a dataset large enough that
`COUNT(*)` or high-offset scans become slow.
