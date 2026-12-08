export type AppLanguage = 'en' | 'hi' | 'gu';
export type AppTheme = 'light' | 'dark';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface VehicleModelItem {
  id: string;
  name: string;
  category: 'PV' | 'EV' | 'CV' | 'Other';
}

export interface CustomFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  options?: string[];
}

export interface CustomModuleDef {
  id: string;
  name: string;
  labelHi?: string;
  labelGu?: string;
  enabled: boolean;
  fields: CustomFieldDef[];
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  roleTitle: string;
  dealershipName: string;
  dealershipCity: string;
  language: AppLanguage;
  theme: AppTheme;
  demoSeeded: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceConfig {
  ownerId: string;
  departments: string[];
  vehicleModels: VehicleModelItem[];
  activityCategories: string[];
  platforms: string[];
  taskStatuses: string[];
  leadStatuses: string[];
  disabledCoreModules: string[];
  customModules: CustomModuleDef[];
  customFields: Record<string, CustomFieldDef[]>;
  dashboardVisibleCards: string[];
  reportHeader: string;
  managerSignature: string;
  aiTone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyActivity {
  id: string;
  ownerId: string;
  activityDate: string;
  activityName: string;
  department: string;
  vehicleModel: string;
  category: string;
  description: string;
  assignedPerson: string;
  startTime: string;
  endTime: string;
  status: string;
  priority: PriorityLevel;
  remarks: string;
  attachmentName: string;
  attachmentUrl: string;
  customValues?: Record<string, string>;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SocialPost {
  id: string;
  ownerId: string;
  date: string;
  platform: string;
  vehicleModel: string;
  contentType: string;
  caption: string;
  creativeAttachment: string;
  plannedDate: string;
  publishedDate: string;
  status: string;
  reach: number;
  engagement: number;
  views: number;
  remarks: string;
  customValues?: Record<string, string>;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdCampaign {
  id: string;
  ownerId: string;
  campaignName: string;
  platform: string;
  objective: string;
  vehicleModel: string;
  targetLocation: string;
  dailyBudget: number;
  totalBudget: number;
  startDate: string;
  endDate: string;
  amountSpent: number;
  reach: number;
  impressions: number;
  clicks: number;
  whatsappEnquiries: number;
  leads: number;
  status: string;
  remarks: string;
  syncSource: string;
  customValues?: Record<string, string>;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentCalendarItem {
  id: string;
  ownerId: string;
  date: string;
  category: string;
  vehicleModel: string;
  topic: string;
  creativeType: string;
  caption: string;
  platform: string;
  status: string;
  publishingTime: string;
  remarks: string;
  customValues?: Record<string, string>;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeadRecord {
  id: string;
  ownerId: string;
  enquiryDate: string;
  customerName: string;
  contactNumber: string;
  vehicleModel: string;
  leadSource: string;
  campaignName: string;
  location: string;
  executiveName: string;
  status: string;
  followUpDate: string;
  remarks: string;
  customValues?: Record<string, string>;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EodReport {
  id: string;
  ownerId: string;
  reportDate: string;
  language: AppLanguage;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  socialActivitiesCount: number;
  postsPublished: number;
  reelsVideosCreated: number;
  adActivitiesCount: number;
  totalAdSpend: number;
  leadsGenerated: number;
  achievements: string;
  issuesChallenges: string;
  pendingTomorrow: string;
  overallPerformance: string;
  aiSummary: string;
  status: 'Draft' | 'Finalized' | 'Archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomModuleRecord {
  id: string;
  ownerId: string;
  moduleId: string;
  recordDate: string;
  title: string;
  status: string;
  fields: Record<string, string>;
  remarks: string;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActiveNavKey =
  | 'dashboard'
  | 'activities'
  | 'social'
  | 'ads'
  | 'calendar'
  | 'leads'
  | 'eod'
  | 'reports'
  | 'ai'
  | 'settings'
  | `custom:${string}`;
