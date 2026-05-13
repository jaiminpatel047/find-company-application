export interface HrContact {
  id?:    string;
  company_id?: string;
  name:  string;
  email: string;
  phone: string;
  role:  string;
  linkedin_url?: string;
}

export interface Company {
  id:         string;
  created_at: string;
  name:       string;
  industry:   string;   // primary technology name
  tech_ids?:  string[]; // multiple technology ids
  location:   string;   // "Area, City"
  address?:    string;   // Specific address
  website:    string;
  linkedin_url?: string;
  notes:      string;
  hrs:        HrContact[];
  status?:    'pending' | 'applied';
  applied_at?: string;
}
