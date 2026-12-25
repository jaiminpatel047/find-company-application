export const TECH_CATEGORIES = [
  'Language',
  'Framework',
  'Database',
  'Tool',
  'Cloud',
  'Other',
] as const;

export type TechCategory = (typeof TECH_CATEGORIES)[number];

export interface Technology {
  id: string;
  created_at: string;
  name: string;
  category: TechCategory;
}
