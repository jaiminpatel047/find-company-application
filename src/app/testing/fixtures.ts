export const hr = {
  id: 'h1',
  company_id: 'c0',
  created_at: '2026-01-01',
  name: 'Mira',
  email: 'mira@acme.test',
  phone: '1',
  role: 'HR',
  linkedin_url: 'linkedin.com/in/mira',
};
export const companies = Array.from({ length: 11 }, (_, i) => ({
  id: `c${i}`,
  created_at: '2026-01-01',
  name: `Company ${i}`,
  industry: 'React',
  location: 'SG Highway, Ahmedabad',
  website: 'acme.test',
  notes: '',
  company_technologies: [{ technology_id: 't1' }, { technology_id: 't2' }],
  hrs: [hr],
}));
export const application = {
  id: 'a1',
  created_at: '2026-01-01',
  cid: 'c0',
  pos: 'Engineer',
  date: '2026-01-02T10:00:00',
  status: 'Applied',
  hr: 'Mira',
  url: '',
  notes: '',
};
export const tables = {
  companies,
  applications: [application],
  hrs: [
    {
      ...hr,
      company: {
        id: 'c0',
        name: 'Company 0',
        industry: 'React',
        location: 'SG Highway, Ahmedabad',
      },
    },
  ],
  technologies: [
    { id: 't1', name: 'React', category: 'Framework' },
    { id: 't2', name: 'Node', category: 'Framework' },
  ],
  locations: [
    { id: 'l1', city: 'Ahmedabad', area: 'SG Highway', state: 'Gujarat', country: 'India' },
  ],
  email_templates: [
    { id: 'e1', name: 'Intro', subject: '{{techs}} at {{company}}', body: 'I am {{name}}' },
  ],
  users: [
    {
      id: 'u1',
      first_name: 'Asha',
      last_name: 'Rao',
      email: 'asha@example.test',
      role: 'admin',
      address: 'Surat',
    },
  ],
};

export const company = { ...companies[0], tech_ids: ['t1', 't2'] };
