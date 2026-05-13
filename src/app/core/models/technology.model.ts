export type TechCategory = 'Language' | 'Framework' | 'Database' | 'Tool' | 'Cloud' | 'Other';

export interface Technology {
  id:          string;
  created_at:  string;
  name:        string;
  category:    TechCategory;
}