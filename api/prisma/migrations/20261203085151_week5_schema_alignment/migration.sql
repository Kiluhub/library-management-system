
-- Preserve existing booking statuses
UPDATE "Booking"
SET "status" = 'CONFIRMED'
WHERE "status" = 'PENDING';

-- Update BookingStatus enum
BEGIN;
CREATE TYPE "BookingStatus_new" AS ENUM ('CONFIRMED', 'CANCELLED');
ALTER TABLE "Booking" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Booking"
ALTER COLUMN "status" TYPE "BookingStatus_new"
USING ("status"::text::"BookingStatus_new");
ALTER TYPE "BookingStatus" RENAME TO "BookingStatus_old";
ALTER TYPE "BookingStatus_new" RENAME TO "BookingStatus";
DROP TYPE "BookingStatus_old";
ALTER TABLE "Booking" ALTER COLUMN "status" SET DEFAULT 'CONFIRMED';
COMMIT;

-- Update BorrowStatus enum, converting REJECTED to CANCELLED
BEGIN;
CREATE TYPE "BorrowStatus_new" AS ENUM (
  'REQUESTED', 'APPROVED', 'BORROWED',
  'RETURNED', 'OVERDUE', 'CANCELLED'
);
ALTER TABLE "BorrowRequest" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "BorrowRequest"
ALTER COLUMN "status" TYPE "BorrowStatus_new"
USING (
  CASE
    WHEN "status"::text = 'REJECTED' THEN 'CANCELLED'
    ELSE "status"::text
  END
)::"BorrowStatus_new";
ALTER TYPE "BorrowStatus" RENAME TO "BorrowStatus_old";
ALTER TYPE "BorrowStatus_new" RENAME TO "BorrowStatus";
DROP TYPE "BorrowStatus_old";
ALTER TABLE "BorrowRequest" ALTER COLUMN "status" SET DEFAULT 'REQUESTED';
COMMIT;

-- Add book details and preserve existing borrow requests
ALTER TABLE "BorrowRequest"
ADD COLUMN "bookAuthor" TEXT,
ADD COLUMN "bookTitle" TEXT;

UPDATE "BorrowRequest" AS br
SET
  "bookTitle" = b."title",
  "bookAuthor" = b."author"
FROM "Book" AS b
WHERE br."bookId" = b."id";

ALTER TABLE "BorrowRequest"
ALTER COLUMN "bookAuthor" SET NOT NULL,
ALTER COLUMN "bookTitle" SET NOT NULL;

-- Add space capacity
ALTER TABLE "Space"
ADD COLUMN "capacity" INTEGER NOT NULL DEFAULT 1;
