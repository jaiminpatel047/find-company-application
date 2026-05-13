export type AppStatus = 'Applied' | 'Interview' | 'Offered' | 'Rejected' | 'Hired';

export interface Application {
  id:         string;
  created_at: string;
  cid:        string;     // company id
  pos:        string;     // position title
  date:       string;     // ISO date applied
  status:     AppStatus;
  hr:         string;
  url:        string;
  notes:      string;
}