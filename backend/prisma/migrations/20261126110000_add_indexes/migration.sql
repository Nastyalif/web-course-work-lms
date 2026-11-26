CREATE INDEX "Cohort_courseId_startsAt_idx" ON "Cohort"("courseId", "startsAt");

CREATE INDEX "Course_status_level_language_idx" ON "Course"("status", "level", "language");

CREATE INDEX "Course_teacherId_idx" ON "Course"("teacherId");

CREATE INDEX "CourseTopic_topicId_idx" ON "CourseTopic"("topicId");

CREATE INDEX "Enrollment_cohortId_idx" ON "Enrollment"("cohortId");

CREATE INDEX "Enrollment_userId_idx" ON "Enrollment"("userId");

CREATE INDEX "LessonProgress_enrollmentId_idx" ON "LessonProgress"("enrollmentId");

CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

CREATE INDEX "Submission_enrollmentId_idx" ON "Submission"("enrollmentId");

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "Course_title_trgm_idx" ON "Course" USING GIN ("title" gin_trgm_ops);
