# 0003: Atomic UPDATE for Seat Reservation

Status: Accepted, 2026-11-30

## Context

`POST /cohorts/{id}/enrollments` lets a student reserve one seat in a cohort with a fixed
`seatsTotal`. Many students can attempt to enroll in the same cohort at the same time, and when
only one seat is left, exactly one request must succeed.

## Options Considered

1. A single atomic statement: `UPDATE "Cohort" SET "seatsTaken" = "seatsTaken" + 1 WHERE id = $1
AND "seatsTaken" < "seatsTotal"` via `$executeRaw` inside a Prisma `$transaction`, followed by
   `Enrollment` creation; zero rows updated means the seat is gone.
2. `SELECT ... FOR UPDATE` to lock the cohort row, read `seatsTaken`, compare it to `seatsTotal`
   in application code, then `UPDATE` and `INSERT` if there is room.
3. Read `seatsTaken` and `seatsTotal` without any lock, compare in application code, then write.

Option 3 is a plain read-then-write race: two concurrent requests can both read the same
`seatsTaken` before either writes, so both can pass the check and both can insert, oversubscribing
the cohort. Option 2 fixes the race by taking a row lock, but it holds that lock for the whole
read-compare-write sequence, serializing every enrollment attempt on a cohort behind an explicit
lock, and the correctness still depends on the application code doing the check correctly between
the lock and the write.

## Decision

Make the check and the increment a single SQL statement guarded by `WHERE "seatsTaken" <
"seatsTotal"`, so the database's own row-level write serialization is the only thing enforcing
the seat limit; the application never has a window where it has read a stale count and is about
to act on it.

## Consequences

- Pros: no read-then-write race is possible, no explicit locking code is needed, the invariant is
  also backed by a `CHECK (seatsTaken >= 0 AND seatsTaken <= seatsTotal)` constraint as a second
  line of defense.
- Cons: the decrement path (cancelling an enrollment) needs the same atomic-statement discipline
  or the same risk reappears there; the logic lives in a raw SQL fragment instead of Prisma's
  query builder, which is slightly less type-safe.

## Revisit Condition

Revisit if cohorts need waitlisting, since a simple capacity gate can no longer express "accept
anyway and queue."
