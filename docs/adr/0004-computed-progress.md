# 0004: Progress Computed from Completion Marks, Not Stored as a Percent

Status: Accepted, 2026-11-30

## Context

Each enrollment needs to show a completion percentage across the course's lessons. The set of
lessons in a course can change after a student has started it (a teacher can add or remove a
lesson), and the percentage shown must stay correct.

## Options Considered

1. Compute `percent = round(100 * completedLessons / totalLessons)` on every read, where
   `totalLessons` comes from the current `Lesson` rows of the course and `completedLessons` from
   the `LessonProgress` rows of that enrollment.
2. Store a `progressPercent` column on `Enrollment`, updated whenever a lesson is marked or
   unmarked complete.

Storing the percentage avoids recomputing it on every read, but it has to be kept in sync by hand
at every place that changes the lesson count or a completion mark, and it silently goes stale the
moment a teacher adds or removes a lesson after a student has already made progress, since
nothing re-triggers that update path.

## Decision

Treat `LessonProgress` rows as the only source of truth and compute the percentage with a pure
function (`shared/progress.ts`) at read time from the current lesson count and completion marks.

## Consequences

- Pros: the percentage can never drift from the underlying data; adding or removing a lesson is
  reflected correctly without any extra update step; the calculation is a pure function, so it is
  trivial to unit test (0 lessons, rounding, 100%).
- Cons: computing the percentage costs a count query over lessons and progress marks on every
  read instead of a single column read; this is acceptable at the scale of this project (at most
  a few dozen lessons per course).

## Revisit Condition

Revisit if a course's progress needs to be read at very high frequency or very large scale, where
a cached, invalidated-on-write percentage would be worth the added complexity of keeping it in
sync.
