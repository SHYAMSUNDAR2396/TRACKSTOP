export interface TrackerHit {
  appName: string;
  domain: string;
  category: string;
  owner: string;
  description: string;
  timestamp: number;
  blocked: boolean;
}

export interface AppSummary {
  appName: string;
  packageName: string;
  hits: TrackerHit[];
  isBlocked: boolean;
  trackerCount: number;
  topCategory: string;
  privacyScore: number;
}

export interface BlockPreference {
  appName: string;
  blockedCategories: string[];
}
