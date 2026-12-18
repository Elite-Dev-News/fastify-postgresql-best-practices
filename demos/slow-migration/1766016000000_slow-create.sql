-- Up Migration
SELECT pg_sleep(2);
CREATE TABLE race_check (id integer PRIMARY KEY);

-- Down Migration
DROP TABLE race_check;
