-- Up Migration
CREATE TABLE trainers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(100) NOT NULL CHECK (name ~ '[^[:space:]]'),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Down Migration
DROP TABLE trainers;
