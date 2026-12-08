import type {
  AdCampaign,
  ContentCalendarItem,
  DailyActivity,
  LeadRecord,
  SocialPost,
  WorkspaceConfig,
} from '../types';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateIso(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMonthPrefix(dateIso = getTodayIso()): string {
  return dateIso.slice(0, 7);
}

export function getWeekBounds(dateIso = getTodayIso()): { start: string; end: string } {
  const dt = new Date(`${dateIso}T00:00:00`);
  const day = dt.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(dt);
  mon.setDate(dt.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  return { start: fmt(mon), end: fmt(sun) };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(Number.isFinite(n) ? n : 0);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export const ALL_DASHBOARD_CARD_KEYS = [
  'todayActivities',
  'completedTasks',
  'pendingTasks',
  'overdueTasks',
  'socialPublished',
  'reelsCreated',
  'metaAdsSpend',
  'googleAdsSpend',
  'totalLeads',
  'whatsappEnquiries',
  'totalBudget',
  'amountSpent',
  'remainingBudget',
];

export function createDefaultWorkspaceConfig(ownerId: string): Omit<WorkspaceConfig, 'createdAt' | 'updatedAt'> {
  return {
    ownerId,
    departments: ['PV', 'EV', 'Commercial', 'Other'],
    vehicleModels: [
      { id: 'thar-roxx', name: 'Thar Roxx', category: 'PV' },
      { id: 'xuv-3xo', name: 'XUV 3XO', category: 'PV' },
      { id: 'xuv700', name: 'XUV700', category: 'PV' },
      { id: 'scorpio-n', name: 'Scorpio-N', category: 'PV' },
      { id: 'scorpio-classic', name: 'Scorpio Classic', category: 'PV' },
      { id: 'bolero-neo', name: 'Bolero Neo', category: 'PV' },
      { id: 'xuv400-ev', name: 'XUV400 EV', category: 'EV' },
      { id: 'be-6', name: 'BE 6', category: 'EV' },
      { id: 'xev-9e', name: 'XEV 9e', category: 'EV' },
      { id: 'bolero-pik-up', name: 'Bolero Pik-Up', category: 'CV' },
      { id: 'jeeto', name: 'Jeeto', category: 'CV' },
      { id: 'supro', name: 'Supro', category: 'CV' },
    ],
    activityCategories: [
      'Social Media',
      'Meta Ads',
      'Google Ads',
      'Content Shoot',
      'Reel / Video Editing',
      'Lead Follow-up',
      'Website / GMB',
      'Event / Campaign',
      'Reporting',
      'Other',
    ],
    platforms: ['Facebook', 'Instagram', 'YouTube', 'WhatsApp', 'Google Business'],
    taskStatuses: ['Pending', 'In Progress', 'Completed', 'On Hold'],
    leadStatuses: ['New', 'Contacted', 'Follow-up', 'Test Drive', 'Booking', 'Retail', 'Lost'],
    disabledCoreModules: [],
    customModules: [],
    customFields: {},
    dashboardVisibleCards: [...ALL_DASHBOARD_CARD_KEYS],
    reportHeader: 'Mahindra Authorized Dealership — Digital Marketing Operations Report',
    managerSignature: 'Digital Marketing Manager',
    aiTone: 'Executive & Actionable',
  };
}

export function buildSampleDemoRecords(ownerId: string) {
  const today = getTodayIso();
  const yesterday = getOffsetDateIso(-1);
  const twoDaysAgo = getOffsetDateIso(-2);
  const tomorrow = getOffsetDateIso(1);

  const activities: Omit<DailyActivity, 'createdAt' | 'updatedAt'>[] = [
    {
      id: generateDocId('demo_act'),
      ownerId,
      activityDate: today,
      activityName: 'XUV 3XO Festive Offer Reel Shoot & Edit',
      department: 'PV',
      vehicleModel: 'XUV 3XO',
      category: 'Reel / Video Editing',
      description: 'Shot showroom walkaround reel highlighting panoramic sunroof and ADAS features.',
      assignedPerson: 'Rajesh',
      startTime: '10:00',
      endTime: '12:30',
      status: 'Completed',
      priority: 'High',
      remarks: 'Approved by GM Sales',
      attachmentName: 'xuv3xo_reel_v1.mp4',
      attachmentUrl: '',
      isDemo: true,
    },
    {
      id: generateDocId('demo_act'),
      ownerId,
      activityDate: today,
      activityName: 'Thar Roxx Meta Lead Campaign Bid Review',
      department: 'PV',
      vehicleModel: 'Thar Roxx',
      category: 'Meta Ads',
      description: 'Audited CPL across Ahmedabad & Rajkot radius and paused high-cost ad sets.',
      assignedPerson: 'Rajesh',
      startTime: '14:00',
      endTime: '15:00',
      status: 'In Progress',
      priority: 'Urgent',
      remarks: 'Monitoring afternoon lead flow',
      attachmentName: '',
      attachmentUrl: '',
      isDemo: true,
    },
    {
      id: generateDocId('demo_act'),
      ownerId,
      activityDate: yesterday,
      activityName: 'BE 6 EV Launch Teaser WhatsApp Broadcast',
      department: 'EV',
      vehicleModel: 'BE 6',
      category: 'Social Media',
      description: 'Send EV VIP preview invite creative to existing SUV enquiry database.',
      assignedPerson: 'Rajesh',
      startTime: '16:00',
      endTime: '17:30',
      status: 'Pending',
      priority: 'High',
      remarks: 'Waiting for final dealer phone footer',
      attachmentName: '',
      attachmentUrl: '',
      isDemo: true,
    },
  ];

  const socialPosts: Omit<SocialPost, 'createdAt' | 'updatedAt'>[] = [
    {
      id: generateDocId('demo_soc'),
      ownerId,
      date: today,
      platform: 'Instagram',
      vehicleModel: 'XUV 3XO',
      contentType: 'Reels Creation',
      caption: 'Experience the all-new Mahindra XUV 3XO with Skyroof. Book your test drive today!',
      creativeAttachment: 'xuv3xo_skyroof_reel',
      plannedDate: today,
      publishedDate: today,
      status: 'Published',
      reach: 18400,
      engagement: 1420,
      views: 24500,
      remarks: 'Strong local share rate',
      isDemo: true,
    },
    {
      id: generateDocId('demo_soc'),
      ownerId,
      date: today,
      platform: 'Facebook',
      vehicleModel: 'Bolero Pik-Up',
      contentType: 'Post Publishing',
      caption: 'Har business ka bharosa — Mahindra Bolero Pik-Up ExtraStrong. Low down payment scheme available.',
      creativeAttachment: 'bolero_pikup_scheme.png',
      plannedDate: today,
      publishedDate: today,
      status: 'Published',
      reach: 9600,
      engagement: 540,
      views: 11200,
      remarks: 'Good commercial enquiries',
      isDemo: true,
    },
    {
      id: generateDocId('demo_soc'),
      ownerId,
      date: tomorrow,
      platform: 'YouTube',
      vehicleModel: 'XEV 9e',
      contentType: 'Video Editing',
      caption: 'Mahindra XEV 9e Electric Origin SUV — Interior & Range Walkaround',
      creativeAttachment: 'xev9e_walkaround_draft',
      plannedDate: tomorrow,
      publishedDate: '',
      status: 'Designing',
      reach: 0,
      engagement: 0,
      views: 0,
      remarks: 'Thumbnail in review',
      isDemo: true,
    },
  ];

  const adCampaigns: Omit<AdCampaign, 'createdAt' | 'updatedAt'>[] = [
    {
      id: generateDocId('demo_ad'),
      ownerId,
      campaignName: 'Thar Roxx 4x4 Test Drive Lead Gen',
      platform: 'Meta Ads',
      objective: 'Lead Generation',
      vehicleModel: 'Thar Roxx',
      targetLocation: '35 km Showroom Radius',
      dailyBudget: 1500,
      totalBudget: 45000,
      startDate: twoDaysAgo,
      endDate: getOffsetDateIso(28),
      amountSpent: 16500,
      reach: 84200,
      impressions: 129000,
      clicks: 2480,
      whatsappEnquiries: 38,
      leads: 94,
      status: 'Active',
      remarks: 'High conversion from Carousel creative',
      syncSource: 'manual',
      isDemo: true,
    },
    {
      id: generateDocId('demo_ad'),
      ownerId,
      campaignName: 'Mahindra SUV Dealer Near Me Search',
      platform: 'Google Ads',
      objective: 'Showroom Visit',
      vehicleModel: 'Scorpio-N',
      targetLocation: 'City + Highway Belt',
      dailyBudget: 1200,
      totalBudget: 36000,
      startDate: twoDaysAgo,
      endDate: getOffsetDateIso(28),
      amountSpent: 11400,
      reach: 29500,
      impressions: 42800,
      clicks: 1620,
      whatsappEnquiries: 21,
      leads: 62,
      status: 'Active',
      remarks: 'Exact match keywords performing well',
      syncSource: 'manual',
      isDemo: true,
    },
  ];

  const calendarItems: Omit<ContentCalendarItem, 'createdAt' | 'updatedAt'>[] = [
    {
      id: generateDocId('demo_cal'),
      ownerId,
      date: today,
      category: 'PV',
      vehicleModel: 'XUV700',
      topic: 'XUV700 AX7L Delivery Celebration Reel',
      creativeType: 'Reel',
      caption: 'Another proud Mahindra XUV700 family! Congratulations on your new flagship SUV.',
      platform: 'Instagram',
      status: 'Published',
      publishingTime: '11:30',
      remarks: 'Customer testimonial included',
      isDemo: true,
    },
    {
      id: generateDocId('demo_cal'),
      ownerId,
      date: tomorrow,
      category: 'EV',
      vehicleModel: 'BE 6',
      topic: 'BE 6 Fast Charging & Range Explainer',
      creativeType: 'Carousel',
      caption: '20% to 80% fast charge in 20 minutes. Discover the future with Mahindra BE 6.',
      platform: 'Instagram',
      status: 'Scheduled',
      publishingTime: '17:00',
      remarks: 'Slide 3 needs price disclaimer',
      isDemo: true,
    },
    {
      id: generateDocId('demo_cal'),
      ownerId,
      date: getOffsetDateIso(2),
      category: 'CV',
      vehicleModel: 'Bolero Pik-Up',
      topic: 'Fleet Owner EMI & Mileage Highlight',
      creativeType: 'Static Post',
      caption: 'Boost your daily transport profit with Mahindra Bolero Pik-Up.',
      platform: 'WhatsApp',
      status: 'Ready',
      publishingTime: '10:00',
      remarks: 'WhatsApp broadcast creative',
      isDemo: true,
    },
  ];

  const leads: Omit<LeadRecord, 'createdAt' | 'updatedAt'>[] = [
    {
      id: generateDocId('demo_lead'),
      ownerId,
      enquiryDate: today,
      customerName: 'Kiranbhai Patel',
      contactNumber: '98250-11223',
      vehicleModel: 'Thar Roxx',
      leadSource: 'Meta Ads',
      campaignName: 'Thar Roxx 4x4 Test Drive Lead Gen',
      location: 'SG Highway',
      executiveName: 'Amit Shah',
      status: 'Test Drive',
      followUpDate: tomorrow,
      remarks: 'Interested in AX7L Diesel Automatic',
      isDemo: true,
    },
    {
      id: generateDocId('demo_lead'),
      ownerId,
      enquiryDate: today,
      customerName: 'Mahesh Jadeja',
      contactNumber: '98980-44556',
      vehicleModel: 'Scorpio-N',
      leadSource: 'Google Ads',
      campaignName: 'Mahindra SUV Dealer Near Me Search',
      location: 'Bopal',
      executiveName: 'Priya Desai',
      status: 'Follow-up',
      followUpDate: tomorrow,
      remarks: 'Requested exchange valuation for old sedan',
      isDemo: true,
    },
    {
      id: generateDocId('demo_lead'),
      ownerId,
      enquiryDate: yesterday,
      customerName: 'Suresh Parmar',
      contactNumber: '97240-77889',
      vehicleModel: 'XUV 3XO',
      leadSource: 'WhatsApp',
      campaignName: 'Organic WhatsApp Enquiry',
      location: 'Naroda',
      executiveName: 'Amit Shah',
      status: 'Booking',
      followUpDate: getOffsetDateIso(3),
      remarks: 'Booking amount ₹21,000 received',
      isDemo: true,
    },
  ];

  return { activities, socialPosts, adCampaigns, calendarItems, leads };
}
