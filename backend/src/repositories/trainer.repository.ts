import { pool } from "../config/database";

type Trainer = {
  id: number;
  name: string;
  mobileNumber: string;
  createdAt: Date;
};

export async function insertTrainer(name: string, mobileNumber: string) {
  const { rows } = await pool.query<Trainer>(
    'INSERT INTO trainers (name, "mobileNumber") VALUES ($1, $2) ON CONFLICT ("mobileNumber") DO NOTHING RETURNING id, name, "mobileNumber", "createdAt"',
    [name, mobileNumber],
  );
  return rows[0];
}

export async function findTrainers() {
  const { rows } = await pool.query<Trainer>(
    'SELECT id, name, "mobileNumber", "createdAt" FROM trainers ORDER BY name, id',
  );
  return rows;
}
