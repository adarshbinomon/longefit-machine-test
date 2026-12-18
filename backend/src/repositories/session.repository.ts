import { pool } from "../config/database";
import type {
  SessionInput,
  SessionQuery,
} from "../validators/session.validator";

type Session = Omit<SessionInput, "startsAt"> & {
  id: number;
  startsAt: Date;
  createdAt: Date;
  updatedAt: Date;
  clientName: string;
  trainerName: string;
};
const joins =
  'JOIN clients c ON c.id=s."clientId" JOIN trainers t ON t.id=s."trainerId"';
const fields = 's.*, c.name AS "clientName", t.name AS "trainerName"';
const select = `SELECT ${fields} FROM sessions s ${joins}`;
export async function list({ page, limit, search, status }: SessionQuery) {
  const {
    rows: [result],
  } = await pool.query<{
    sessions: Session[];
    total: number;
    upcoming: number;
    completed: number;
    matched: number;
  }>(
    `
    WITH filtered AS (
      ${select}
      WHERE ($1::text IS NULL OR s.status=$1)
        AND ($2::text='' OR strpos(lower(s.title),lower($2))>0
          OR strpos(lower(c.name),lower($2))>0 OR strpos(lower(t.name),lower($2))>0)
    ), page_rows AS (
      SELECT * FROM filtered ORDER BY "startsAt",id LIMIT $3 OFFSET $4
    )
    SELECT count(*)::int AS total,
      (count(*) FILTER (WHERE status='Scheduled' AND "startsAt">now()))::int AS upcoming,
      (count(*) FILTER (WHERE status='Completed'))::int AS completed,
      (SELECT count(*)::int FROM filtered) AS matched,
      COALESCE((SELECT json_agg(p ORDER BY p."startsAt",p.id) FROM page_rows p),'[]') AS sessions
    FROM sessions`,
    [status ?? null, search, limit, (page - 1) * limit],
  );
  if (!result) throw new Error("Missing session summary");
  const { sessions, matched, total, upcoming, completed } = result;
  return {
    sessions,
    pagination: {
      page,
      limit,
      total: matched,
      totalPages: Math.ceil(matched / limit),
    },
    summary: { total, upcoming, completed },
  };
}
export async function find(id: number) {
  const { rows } = await pool.query<
    Session & { clientMobileNumber: string; trainerMobileNumber: string }
  >(
    `SELECT ${fields}, c."mobileNumber" AS "clientMobileNumber",
       t."mobileNumber" AS "trainerMobileNumber"
     FROM sessions s ${joins} WHERE s.id=$1`,
    [id],
  );
  return rows[0];
}

// Return the changed row and both display names in one atomic statement.
async function change(sql: string, values: (string | number)[]) {
  const result = await pool.query<Session>(
    `WITH changed AS (${sql} RETURNING *) SELECT ${fields} FROM changed s ${joins}`,
    values,
  );
  return result.rows[0];
}
function values(input: SessionInput) {
  return [
    input.title,
    input.clientId,
    input.trainerId,
    input.startsAt,
    input.durationMinutes,
    input.status,
  ];
}
export function insert(input: SessionInput) {
  return change(
    'INSERT INTO sessions (title,"clientId","trainerId","startsAt","durationMinutes",status) VALUES ($1,$2,$3,$4,$5,$6)',
    values(input),
  );
}
export function replace(id: number, input: SessionInput) {
  return change(
    'UPDATE sessions SET title=$1,"clientId"=$2,"trainerId"=$3,"startsAt"=$4,"durationMinutes"=$5,status=$6 WHERE id=$7',
    [...values(input), id],
  );
}
export function setStatus(id: number, status: SessionInput["status"]) {
  return change("UPDATE sessions SET status=$1 WHERE id=$2", [status, id]);
}
export async function remove(id: number) {
  return (
    (await pool.query("DELETE FROM sessions WHERE id=$1", [id])).rowCount === 1
  );
}
