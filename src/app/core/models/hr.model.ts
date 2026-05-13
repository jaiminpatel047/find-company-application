export interface Hr {
  id: string;
  created_at: string;
  company_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  linkedin_url?: string;
  company?: {
    id: string;
    name: string;
    industry: string;
    location: string;
  };
}
