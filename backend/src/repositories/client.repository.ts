import { pool } from "../config/database";

type Client = {
  id: number;
  name: string;
  mobileNumber: string;
  createdAt: Date;
};

export async function insertClient(name: string, mobileNumber: string) {
  const { rows } = await pool.query<Client>(
    'INSERT INTO clients (name, "mobileNumber") VALUES ($1, $2) ON CONFLICT ("mobileNumber") DO NOTHING RETURNING id, name, "mobileNumber", "createdAt"',
    [name, mobileNumber],
  );
  return rows[0];
}

export async function findClients() {
  const { rows } = await pool.query<Client>(
    'SELECT id, name, "mobileNumber", "createdAt" FROM clients ORDER BY name, id',
  );
  return rows;
}
