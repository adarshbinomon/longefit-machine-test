-- Up Migration
CREATE TABLE sessions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title varchar(200) NOT NULL CHECK (title ~ '[^[:space:]]'),
  client_id integer NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  trainer_id integer NOT NULL REFERENCES trainers(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  status varchar(20) NOT NULL DEFAULT 'Scheduled'
    CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Cancelled')),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX sessions_starts_at_idx ON sessions (starts_at);
CREATE INDEX sessions_client_id_idx ON sessions (client_id);
CREATE INDEX sessions_trainer_id_idx ON sessions (trainer_id);

CREATE FUNCTION touch_session_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END;
$$;

CREATE TRIGGER sessions_before_update
BEFORE UPDATE ON sessions
FOR EACH ROW EXECUTE FUNCTION touch_session_updated_at();

-- Down Migration
DROP TABLE sessions;
DROP FUNCTION touch_session_updated_at();
