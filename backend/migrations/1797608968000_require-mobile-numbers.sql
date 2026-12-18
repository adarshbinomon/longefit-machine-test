-- Up Migration
-- Use a synthetic prefix for legacy demo records only. Skip occupied numbers.
DO $$
DECLARE
  person record;
  candidate text;
  counter integer := 0;
BEGIN
  FOR person IN
    SELECT 'client' AS role_name, id FROM clients WHERE "mobileNumber" IS NULL
    UNION ALL
    SELECT 'trainer', id FROM trainers WHERE "mobileNumber" IS NULL
    ORDER BY role_name, id
  LOOP
    LOOP
      counter := counter + 1;
      candidate := (1000000000 + counter)::text;
      EXIT WHEN NOT EXISTS (SELECT FROM clients WHERE "mobileNumber" = candidate)
            AND NOT EXISTS (SELECT FROM trainers WHERE "mobileNumber" = candidate);
    END LOOP;
    IF person.role_name = 'client' THEN
      UPDATE clients SET "mobileNumber" = candidate WHERE id = person.id AND "mobileNumber" IS NULL;
    ELSE
      UPDATE trainers SET "mobileNumber" = candidate WHERE id = person.id AND "mobileNumber" IS NULL;
    END IF;
  END LOOP;
END;
$$;

ALTER TABLE clients VALIDATE CONSTRAINT clients_mobile_required;
ALTER TABLE trainers VALIDATE CONSTRAINT trainers_mobile_required;
ALTER TABLE clients ALTER COLUMN "mobileNumber" SET NOT NULL;
ALTER TABLE trainers ALTER COLUMN "mobileNumber" SET NOT NULL;

-- Down Migration
-- Keep assigned numbers to avoid losing subsequent edits.
ALTER TABLE trainers ALTER COLUMN "mobileNumber" DROP NOT NULL;
ALTER TABLE clients ALTER COLUMN "mobileNumber" DROP NOT NULL;
