-- CreateTable
CREATE TABLE "student_participation" (
    "id" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "attendedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_participation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_participation_studentId_idx" ON "student_participation"("studentId");

-- CreateIndex
CREATE INDEX "student_participation_eventId_idx" ON "student_participation"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "student_participation_studentId_eventId_key" ON "student_participation"("studentId", "eventId");

-- AddForeignKey
ALTER TABLE "student_participation" ADD CONSTRAINT "student_participation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_participation" ADD CONSTRAINT "student_participation_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
