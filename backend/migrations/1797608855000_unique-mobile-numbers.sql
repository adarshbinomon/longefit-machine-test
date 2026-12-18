-- Up Migration
-- NOT VALID preserves legacy records while enforcing the check on new writes.
ALTER TABLE clients ADD COLUMN "mobileNumber" varchar(10) UNIQUE,
  ADD CONSTRAINT clients_mobile_required CHECK ("mobileNumber" IS NOT NULL AND "mobileNumber" ~ '^[0-9]{10}$') NOT VALID;
ALTER TABLE trainers ADD COLUMN "mobileNumber" varchar(10) UNIQUE,
  ADD CONSTRAINT trainers_mobile_required CHECK ("mobileNumber" IS NOT NULL AND "mobileNumber" ~ '^[0-9]{10}$') NOT VALID;

-- Down Migration
ALTER TABLE trainers DROP COLUMN "mobileNumber";
ALTER TABLE clients DROP COLUMN "mobileNumber";
