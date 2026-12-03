# 0002: Access Token in Memory, Refresh Token in httpOnly Cookie

Status: Accepted, 2026-11-29

## Context

The client needs to authenticate requests with a short-lived JWT and recover a session after a
page reload, without exposing long-lived credentials to scripts running on the page.

## Options Considered

1. Access token in memory (a module-level variable, never persisted) plus a 48-byte random
   refresh token, stored only as a SHA-256 hash in the database, sent to the browser as an
   `httpOnly`, `Secure` (in production), `SameSite=Lax` cookie scoped to `/api/auth`, rotated on
   every refresh.
2. Both access and refresh tokens in `localStorage`, attached manually to every request.

`localStorage` is simple and survives a reload without any extra endpoint, but it is readable by
any script running on the page, so a single XSS vulnerability anywhere in the client exposes
every token directly, including the long-lived refresh token.

## Decision

Keep the access token only in memory and the refresh token only in an `httpOnly` cookie with
rotation; the client calls `/auth/refresh` once on startup to restore a session.

## Consequences

- Pros: a refresh token cannot be read or exfiltrated by JavaScript; rotation limits the damage
  window if a refresh token leaks at the network or infrastructure level; the access token's
  short 15-minute lifetime limits the damage window if it leaks.
- Cons: a full page reload always costs one extra round trip to `/auth/refresh` before the UI
  knows who is logged in; cross-origin deployments must keep client and API behind the same
  effective origin (handled here through the Netlify redirect proxy) for the cookie to be sent.

## Revisit Condition

Revisit if the client and API are ever deployed on origins that cannot be unified behind a
single proxy, since `SameSite=Lax` cookies would then stop being sent on cross-site requests.
