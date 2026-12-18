export const sessionStatuses = [
  "Scheduled",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

export type SessionStatus = (typeof sessionStatuses)[number];

export interface SessionDetails extends Session {
  clientMobileNumber: string;
  trainerMobileNumber: string;
}

export interface Person {
  id: number;
  name: string;
  mobileNumber: string;
  createdAt: string;
}

export interface Session {
  id: number;
  title: string;
  clientId: number;
  clientName: string;
  trainerId: number;
  trainerName: string;
  startsAt: string;
  durationMinutes: number;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
}
