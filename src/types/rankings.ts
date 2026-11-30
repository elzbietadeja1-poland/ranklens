export type Rank = { label: string; lo: number; hi: number; tie: boolean; exact: boolean };
export type Institution = {
  id: string;
  name: string;
  short: string;
  country: string;
  region: string;
  sourceUrl: string;
  profile: Record<string, string | number | null>;
  profileRetrieved: string;
  reportingPeriod: string | null;
};
