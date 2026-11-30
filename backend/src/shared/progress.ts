export function calculateProgressPercent(totalLessons: number, completedLessons: number): number {
  if (totalLessons <= 0) {
    return 0;
  }
  return Math.round((100 * completedLessons) / totalLessons);
}
