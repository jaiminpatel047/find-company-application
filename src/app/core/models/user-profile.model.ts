export interface UserProfile {
  id:           string;
  created_at?:  string;
  first_name:   string;
  last_name:    string;
  email:        string;
  address?:     string;
  linkedin_url?: string;
  role:         string;   // default: 'user'
}
