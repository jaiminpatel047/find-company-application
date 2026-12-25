export const APP_STATUSES = ['Applied', 'Interview', 'Offered', 'Rejected', 'Hired'] as const;

export type AppStatus = (typeof APP_STATUSES)[number];

export interface Application {
  id: string;
  created_at: string;
  cid: string; // company id
  pos: string; // position title
  date: string; // date applied, yyyy-MM-dd
  status: AppStatus;
  hr: string;
  url: string;
  notes: string;
}
