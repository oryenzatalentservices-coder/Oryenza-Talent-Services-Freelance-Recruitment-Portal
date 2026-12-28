export const JOB_DOMAINS = [
  'Software & Technology',
  'Sales & Business Development',
  'Design & Creative',
  'Marketing',
  'Project Management',
  'Product Management',
  'Customer Support & Success',
  'Accounts & Finance',
  'Human Resource Management',
  'Business & Strategy',
  'Hardware Technology',
  'Healthcare',
  'Education & Training',
];

export const JOB_DOMAIN_FILTERS = ['All', ...JOB_DOMAINS];

// Smart matcher so legacy labels (e.g. "Engineering", "Sales & BD", "Product & Design")
// still match cleanly when filtering by the official 13 domains.
const DOMAIN_ALIASES = {
  'Software & Technology': ['software', 'technology', 'engineering', 'data & ai', 'it'],
  'Sales & Business Development': ['sales', 'business development', 'bd', 'sales & bd'],
  'Design & Creative': ['design', 'creative', 'ui/ux', 'figma', 'product & design'],
  'Marketing': ['marketing', 'seo', 'growth'],
  'Project Management': ['project management', 'scrum', 'pmo', 'operations'],
  'Product Management': ['product management', 'product'],
  'Customer Support & Success': ['customer support', 'customer success', 'support'],
  'Accounts & Finance': ['accounts', 'finance', 'accounting', 'legal', 'fintech'],
  'Human Resource Management': ['human resource', 'hr', 'recruitment', 'talent acquisition'],
  'Business & Strategy': ['business & strategy', 'strategy', 'consulting', 'operations'],
  'Hardware Technology': ['hardware', 'embedded', 'electronics', 'iot'],
  'Healthcare': ['healthcare', 'pharma', 'medical', 'biotech'],
  'Education & Training': ['education', 'training', 'edtech', 'teaching'],
};

export function matchesDomain(itemDomain = '', selectedDomain = 'All') {
  if (!selectedDomain || selectedDomain === 'All') return true;
  const val = String(itemDomain || '').toLowerCase();
  const sel = String(selectedDomain).toLowerCase();
  if (val === sel || val.includes(sel)) return true;
  const aliases = DOMAIN_ALIASES[selectedDomain] || [];
  return aliases.some(alias => val.includes(alias));
}
