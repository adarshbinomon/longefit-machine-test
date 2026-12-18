-- Up Migration
ALTER TABLE clients RENAME COLUMN created_at TO "createdAt";
ALTER TABLE trainers RENAME COLUMN created_at TO "createdAt";
ALTER TABLE sessions RENAME COLUMN client_id TO "clientId";
ALTER TABLE sessions RENAME COLUMN trainer_id TO "trainerId";
ALTER TABLE sessions RENAME COLUMN starts_at TO "startsAt";
ALTER TABLE sessions RENAME COLUMN duration_minutes TO "durationMinutes";
ALTER TABLE sessions RENAME COLUMN created_at TO "createdAt";
ALTER TABLE sessions RENAME COLUMN updated_at TO "updatedAt";

CREATE OR REPLACE FUNCTION touch_session_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW."updatedAt" := statement_timestamp();
  RETURN NEW;
END;
$$;

-- Down Migration
ALTER TABLE clients RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE trainers RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE sessions RENAME COLUMN "clientId" TO client_id;
ALTER TABLE sessions RENAME COLUMN "trainerId" TO trainer_id;
ALTER TABLE sessions RENAME COLUMN "startsAt" TO starts_at;
ALTER TABLE sessions RENAME COLUMN "durationMinutes" TO duration_minutes;
ALTER TABLE sessions RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE sessions RENAME COLUMN "updatedAt" TO updated_at;

CREATE OR REPLACE FUNCTION touch_session_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END;
$$;
