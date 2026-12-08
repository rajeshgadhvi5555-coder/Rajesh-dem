import type { AppLanguage } from '../types';

export interface TranslationBundle {
  appTitle: string;
  appSubtitle: string;
  nav: {
    dashboard: string;
    activities: string;
    social: string;
    ads: string;
    calendar: string;
    leads: string;
    eod: string;
    reports: string;
    ai: string;
    settings: string;
  };
  common: {
    add: string;
    edit: string;
    delete: string;
    duplicate: string;
    save: string;
    cancel: string;
    search: string;
    filter: string;
    all: string;
    exportExcel: string;
    exportPdf: string;
    print: string;
    copy: string;
    share: string;
    date: string;
    status: string;
    remarks: string;
    actions: string;
    vehicleModel: string;
    department: string;
    platform: string;
    category: string;
    loading: string;
    noRecords: string;
    confirmDelete: string;
    demoDataBadge: string;
    loadDemoData: string;
    clearDemoData: string;
    signOut: string;
    lightMode: string;
    darkMode: string;
    today: string;
    thisWeek: string;
    thisMonth: string;
    customRange: string;
    from: string;
    to: string;
    total: string;
    copied: string;
    saved: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeDesc: string;
    signInGoogle: string;
    securityNote: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    todayActivities: string;
    completedTasks: string;
    pendingTasks: string;
    overdueTasks: string;
    socialPublished: string;
    reelsCreated: string;
    metaAdsSpend: string;
    googleAdsSpend: string;
    totalLeads: string;
    whatsappEnquiries: string;
    totalBudget: string;
    amountSpent: string;
    remainingBudget: string;
    campaignPerformance: string;
    monthlyPerformance: string;
    leadSourceBreakdown: string;
    budgetUtilization: string;
    quickActions: string;
  };
  activities: {
    title: string;
    addTitle: string;
    editTitle: string;
    activityName: string;
    activityDate: string;
    description: string;
    assignedPerson: string;
    startTime: string;
    endTime: string;
    priority: string;
    attachment: string;
    addCategoryPrompt: string;
    dailyView: string;
    weeklyView: string;
    monthlyView: string;
  };
  social: {
    title: string;
    addTitle: string;
    contentType: string;
    caption: string;
    creativeAttachment: string;
    plannedDate: string;
    publishedDate: string;
    reach: string;
    engagement: string;
    views: string;
  };
  ads: {
    title: string;
    addTitle: string;
    campaignName: string;
    objective: string;
    targetLocation: string;
    dailyBudget: string;
    totalBudget: string;
    startDate: string;
    endDate: string;
    amountSpent: string;
    reach: string;
    impressions: string;
    clicks: string;
    whatsappEnquiries: string;
    leads: string;
    cpl: string;
    remainingBudget: string;
    ctr: string;
    apiStatusTitle: string;
    apiStatusDesc: string;
  };
  calendar: {
    title: string;
    addTitle: string;
    topic: string;
    creativeType: string;
    publishingTime: string;
    calendarView: string;
    listView: string;
    tableView: string;
    dragHint: string;
  };
  leads: {
    title: string;
    addTitle: string;
    enquiryDate: string;
    customerName: string;
    contactNumber: string;
    leadSource: string;
    campaignName: string;
    location: string;
    executiveName: string;
    followUpDate: string;
    sourceReport: string;
    modelReport: string;
    executiveReport: string;
  };
  eod: {
    title: string;
    subtitle: string;
    generateAiSummary: string;
    saveReport: string;
    finalizeReport: string;
    achievements: string;
    issuesChallenges: string;
    pendingTomorrow: string;
    overallPerformance: string;
    aiSummaryTitle: string;
    savedReports: string;
  };
  reports: {
    title: string;
    subtitle: string;
    downloadCompleteMonthly: string;
  };
  ai: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    confirmAction: string;
    rejectAction: string;
    actionExecuted: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileTab: string;
    mastersTab: string;
    modulesTab: string;
    backupTab: string;
    exportBackup: string;
    importBackup: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    appTitle: 'Digital Manager Pro',
    appSubtitle: 'AI Powered Dealership Marketing OS',
    nav: {
      dashboard: 'Dashboard',
      activities: 'Daily Activities',
      social: 'Social Media',
      ads: 'Meta & Google Ads',
      calendar: 'Content Calendar',
      leads: 'Leads & Enquiries',
      eod: 'Daily EOD Report',
      reports: 'Reporting Center',
      ai: 'My AI Manager',
      settings: 'Settings',
    },
    common: {
      add: 'Add New',
      edit: 'Edit',
      delete: 'Delete',
      duplicate: 'Duplicate',
      save: 'Save',
      cancel: 'Cancel',
      search: 'Search...',
      filter: 'Filter',
      all: 'All',
      exportExcel: 'Export Excel (.xlsx)',
      exportPdf: 'Export PDF',
      print: 'Print',
      copy: 'Copy',
      share: 'Share',
      date: 'Date',
      status: 'Status',
      remarks: 'Remarks',
      actions: 'Actions',
      vehicleModel: 'Vehicle Model',
      department: 'Department',
      platform: 'Platform',
      category: 'Category',
      loading: 'Loading workspace data...',
      noRecords: 'No records found for the selected filter.',
      confirmDelete: 'Are you sure you want to delete this record?',
      demoDataBadge: 'Demo Data',
      loadDemoData: 'Load Sample Dealership Data',
      clearDemoData: 'Remove All Demo Data',
      signOut: 'Sign Out',
      lightMode: 'Light',
      darkMode: 'Dark',
      today: 'Today',
      thisWeek: 'This Week',
      thisMonth: 'This Month',
      customRange: 'Custom Range',
      from: 'From',
      to: 'To',
      total: 'Total',
      copied: 'Copied to clipboard',
      saved: 'Saved successfully',
    },
    auth: {
      welcomeTitle: 'Digital Manager Pro',
      welcomeDesc: 'Complete daily digital marketing operations, ad spend tracking, lead pipeline, automated EOD reporting, and trilingual AI assistance for your automobile dealership.',
      signInGoogle: 'Sign in with Google',
      securityNote: 'Your dealership workspace data is stored privately in your authenticated Cloud Firestore account.',
    },
    dashboard: {
      title: 'Executive Marketing Dashboard',
      subtitle: 'Live operations overview from your saved dealership records',
      todayActivities: "Today's Total Activities",
      completedTasks: 'Completed Tasks',
      pendingTasks: 'Pending Tasks',
      overdueTasks: 'Overdue Tasks',
      socialPublished: 'Social Posts Published',
      reelsCreated: 'Reels & Videos Created',
      metaAdsSpend: 'Meta Ads Spend & Leads',
      googleAdsSpend: 'Google Ads Spend & Leads',
      totalLeads: 'Total Leads Generated',
      whatsappEnquiries: 'WhatsApp Enquiries',
      totalBudget: 'Total Marketing Budget',
      amountSpent: 'Amount Spent',
      remainingBudget: 'Remaining Budget',
      campaignPerformance: 'Campaign Performance',
      monthlyPerformance: 'Monthly Marketing Performance',
      leadSourceBreakdown: 'Lead Source Breakdown',
      budgetUtilization: 'Budget Utilization',
      quickActions: 'Quick Actions',
    },
    activities: {
      title: 'Daily Work Activity Management',
      addTitle: 'Add Daily Work Activity',
      editTitle: 'Edit Activity',
      activityName: 'Activity Name',
      activityDate: 'Activity Date',
      description: 'Description',
      assignedPerson: 'Assigned Person',
      startTime: 'Start Time',
      endTime: 'End Time',
      priority: 'Priority',
      attachment: 'Attachment / Image Link',
      addCategoryPrompt: 'New category name',
      dailyView: 'Daily',
      weeklyView: 'Weekly',
      monthlyView: 'Monthly',
    },
    social: {
      title: 'Social Media Management',
      addTitle: 'Add Social Media Activity',
      contentType: 'Content Type / Stage',
      caption: 'Caption',
      creativeAttachment: 'Creative Link / Filename',
      plannedDate: 'Planned Date',
      publishedDate: 'Published Date',
      reach: 'Reach',
      engagement: 'Engagement',
      views: 'Views',
    },
    ads: {
      title: 'Meta Ads & Google Ads Management',
      addTitle: 'Add Ad Campaign',
      campaignName: 'Campaign Name',
      objective: 'Campaign Objective',
      targetLocation: 'Target Location',
      dailyBudget: 'Daily Budget (₹)',
      totalBudget: 'Total Budget (₹)',
      startDate: 'Start Date',
      endDate: 'End Date',
      amountSpent: 'Amount Spent (₹)',
      reach: 'Reach',
      impressions: 'Impressions',
      clicks: 'Clicks',
      whatsappEnquiries: 'WhatsApp Enquiries',
      leads: 'Leads',
      cpl: 'Cost Per Lead (CPL)',
      remainingBudget: 'Remaining Budget',
      ctr: 'CTR',
      apiStatusTitle: 'Ad Platform Sync Architecture',
      apiStatusDesc: 'Manual entry active. Official Meta Marketing API & Google Ads API connectors are ready for future OAuth credentials—no synthetic live API metrics are shown.',
    },
    calendar: {
      title: 'Content Planning Calendar',
      addTitle: 'Add Content Plan',
      topic: 'Content Topic',
      creativeType: 'Creative Type',
      publishingTime: 'Publishing Time',
      calendarView: 'Calendar',
      listView: 'List',
      tableView: 'Table',
      dragHint: 'Drag and drop cards between dates to reschedule',
    },
    leads: {
      title: 'Lead & Enquiry Management',
      addTitle: 'Add Customer Enquiry',
      enquiryDate: 'Enquiry Date',
      customerName: 'Customer Name',
      contactNumber: 'Contact Number',
      leadSource: 'Lead Source',
      campaignName: 'Campaign Name',
      location: 'Location',
      executiveName: 'Executive Name',
      followUpDate: 'Follow-up Date',
      sourceReport: 'Source-wise Breakdown',
      modelReport: 'Model-wise Breakdown',
      executiveReport: 'Executive-wise Breakdown',
    },
    eod: {
      title: 'Daily End-of-Day Report (EOD)',
      subtitle: 'Auto-compiled strictly from your saved activities, social posts, ads, and leads',
      generateAiSummary: 'Generate AI Summary',
      saveReport: 'Save Draft',
      finalizeReport: 'Finalize Report',
      achievements: '11. Important Achievements',
      issuesChallenges: '12. Issues & Challenges',
      pendingTomorrow: '13. Pending Work for Tomorrow',
      overallPerformance: '14. Overall Daily Performance',
      aiSummaryTitle: 'AI Executive Summary',
      savedReports: 'Saved EOD History',
    },
    reports: {
      title: 'Reporting Center',
      subtitle: 'Generate, edit, print, and export Excel & PDF dealership reports',
      downloadCompleteMonthly: 'Download Complete Monthly Workbook (.xlsx)',
    },
    ai: {
      title: 'MY AI DIGITAL MANAGER',
      subtitle: 'Speak naturally in Gujarati, Hindi, or English — connected to your live workspace data',
      placeholder: 'Ask in Gujarati, Hindi, or English (e.g. "Aaj ka full day report banao")...',
      send: 'Send',
      confirmAction: 'Approve & Save',
      rejectAction: 'Dismiss',
      actionExecuted: 'Saved to database',
    },
    settings: {
      title: 'Workspace Settings & Customization',
      subtitle: 'Full control over dealership masters, custom modules, fields, and backups',
      profileTab: 'Profile & Dealership',
      mastersTab: 'Masters & Categories',
      modulesTab: 'Modules & Custom Fields',
      backupTab: 'Backup & Restore',
      exportBackup: 'Download Full JSON Backup',
      importBackup: 'Restore from JSON Backup',
    },
  },
  hi: {
    appTitle: 'डिजिटल मैनेजर प्रो',
    appSubtitle: 'AI संचालित डीलरशिप मार्केटिंग सिस्टम',
    nav: {
      dashboard: 'डैशबोर्ड',
      activities: 'दैनिक कार्य',
      social: 'सोशल मीडिया',
      ads: 'मेटा और गूगल विज्ञापन',
      calendar: 'कंटेंट कैलेंडर',
      leads: 'लीड्स और पूछताछ',
      eod: 'दैनिक EOD रिपोर्ट',
      reports: 'रिपोर्टिंग सेंटर',
      ai: 'माई AI डिजिटल मैनेजर',
      settings: 'सेटिंग्स',
    },
    common: {
      add: 'नया जोड़ें',
      edit: 'संपादित करें',
      delete: 'हटाएं',
      duplicate: 'डुप्लीकेट',
      save: 'सहेजें',
      cancel: 'रद्द करें',
      search: 'खोजें...',
      filter: 'फ़िल्टर',
      all: 'सभी',
      exportExcel: 'एक्सेल डाउनलोड (.xlsx)',
      exportPdf: 'PDF डाउनलोड',
      print: 'प्रिंट',
      copy: 'कॉपी करें',
      share: 'शेयर करें',
      date: 'तारीख',
      status: 'स्थिति',
      remarks: 'टिप्पणी',
      actions: 'कार्रवाई',
      vehicleModel: 'वाहन मॉडल',
      department: 'विभाग',
      platform: 'प्लेटफ़ॉर्म',
      category: 'श्रेणी',
      loading: 'डेटा लोड हो रहा है...',
      noRecords: 'चुने गए फ़िल्टर के लिए कोई रिकॉर्ड नहीं मिला।',
      confirmDelete: 'क्या आप वाकई इस रिकॉर्ड को हटाना चाहते हैं?',
      demoDataBadge: 'डेमो डेटा',
      loadDemoData: 'सैंपल डीलरशिप डेटा लोड करें',
      clearDemoData: 'सभी डेमो डेटा हटाएं',
      signOut: 'लॉग आउट',
      lightMode: 'लाइट',
      darkMode: 'डार्क',
      today: 'आज',
      thisWeek: 'इस सप्ताह',
      thisMonth: 'इस महीने',
      customRange: 'कस्टम तारीख',
      from: 'से',
      to: 'तक',
      total: 'कुल',
      copied: 'क्लिपबोर्ड पर कॉपी हो गया',
      saved: 'सफलतापूर्वक सहेजा गया',
    },
    auth: {
      welcomeTitle: 'डिजिटल मैनेजर प्रो',
      welcomeDesc: 'अपने ऑटोमोबाइल डीलरशिप के दैनिक डिजिटल मार्केटिंग कार्य, विज्ञापन बजट, लीड ट्रैकिंग, ऑटोमैटिक EOD रिपोर्ट और हिंदी/गुजराती AI असिस्टेंट को एक ही स्थान से प्रबंधित करें।',
      signInGoogle: 'Google से साइन इन करें',
      securityNote: 'आपका सारा डेटा आपके सुरक्षित Cloud Firestore खाते में निजी रूप से संग्रहीत होता है।',
    },
    dashboard: {
      title: 'कार्यकारी मार्केटिंग डैशबोर्ड',
      subtitle: 'आपके सहेजे गए रिकॉर्ड से लाइव प्रदर्शन सारांश',
      todayActivities: 'आज के कुल कार्य',
      completedTasks: 'पूर्ण कार्य',
      pendingTasks: 'लंबित कार्य',
      overdueTasks: 'अतिदेय (Overdue) कार्य',
      socialPublished: 'प्रकाशित सोशल पोस्ट',
      reelsCreated: 'रील्स और वीडियो',
      metaAdsSpend: 'मेटा विज्ञापन खर्च व लीड्स',
      googleAdsSpend: 'गूगल विज्ञापन खर्च व लीड्स',
      totalLeads: 'कुल प्राप्त लीड्स',
      whatsappEnquiries: 'व्हाट्सएप पूछताछ',
      totalBudget: 'कुल मार्केटिंग बजट',
      amountSpent: 'खर्च की गई राशि',
      remainingBudget: 'शेष बजट',
      campaignPerformance: 'कैंपेन प्रदर्शन',
      monthlyPerformance: 'मासिक मार्केटिंग प्रदर्शन',
      leadSourceBreakdown: 'लीड स्रोत विश्लेषण',
      budgetUtilization: 'बजट उपयोग',
      quickActions: 'त्वरित कार्य',
    },
    activities: {
      title: 'दैनिक कार्य प्रबंधन',
      addTitle: 'नया दैनिक कार्य जोड़ें',
      editTitle: 'कार्य संपादित करें',
      activityName: 'कार्य का नाम',
      activityDate: 'कार्य की तारीख',
      description: 'विवरण',
      assignedPerson: 'जिम्मेदार व्यक्ति',
      startTime: 'शुरू समय',
      endTime: 'समाप्ति समय',
      priority: 'प्राथमिकता',
      attachment: 'अटैचमेंट / इमेज लिंक',
      addCategoryPrompt: 'नई श्रेणी का नाम',
      dailyView: 'दैनिक',
      weeklyView: 'साप्ताहिक',
      monthlyView: 'मासिक',
    },
    social: {
      title: 'सोशल मीडिया प्रबंधन',
      addTitle: 'सोशल मीडिया गतिविधि जोड़ें',
      contentType: 'कंटेंट प्रकार / चरण',
      caption: 'कैप्शन',
      creativeAttachment: 'क्रिएटिव लिंक / फ़ाइल नाम',
      plannedDate: 'नियोजित तारीख',
      publishedDate: 'प्रकाशन तारीख',
      reach: 'रीच (Reach)',
      engagement: 'एंगेजमेंट',
      views: 'व्यूज़',
    },
    ads: {
      title: 'मेटा और गूगल विज्ञापन प्रबंधन',
      addTitle: 'नया विज्ञापन कैंपेन जोड़ें',
      campaignName: 'कैंपेन का नाम',
      objective: 'कैंपेन उद्देश्य',
      targetLocation: 'लक्षित क्षेत्र',
      dailyBudget: 'दैनिक बजट (₹)',
      totalBudget: 'कुल बजट (₹)',
      startDate: 'शुरू तारीख',
      endDate: 'समाप्ति तारीख',
      amountSpent: 'खर्च राशि (₹)',
      reach: 'रीच',
      impressions: 'इम्प्रेशन',
      clicks: 'क्लिक्स',
      whatsappEnquiries: 'व्हाट्सएप पूछताछ',
      leads: 'लीड्स',
      cpl: 'प्रति लीड लागत (CPL)',
      remainingBudget: 'शेष बजट',
      ctr: 'CTR',
      apiStatusTitle: 'विज्ञापन प्लेटफ़ॉर्म सिंक स्थिति',
      apiStatusDesc: 'मैन्युअल एंट्री सक्रिय है। भविष्य में आधिकारिक Meta और Google Ads API जोड़ने के लिए तैयार सिस्टम—कोई नकली लाइव डेटा नहीं दिखाया जाता।',
    },
    calendar: {
      title: 'कंटेंट प्लानिंग कैलेंडर',
      addTitle: 'नया कंटेंट प्लान जोड़ें',
      topic: 'कंटेंट विषय',
      creativeType: 'क्रिएटिव प्रकार',
      publishingTime: 'प्रकाशन समय',
      calendarView: 'कैलेंडर',
      listView: 'सूची',
      tableView: 'तालिका',
      dragHint: 'तारीख बदलने के लिए कार्ड को ड्रैग और ड्रॉप करें',
    },
    leads: {
      title: 'लीड और पूछताछ प्रबंधन',
      addTitle: 'नई ग्राहक पूछताछ जोड़ें',
      enquiryDate: 'पूछताछ तारीख',
      customerName: 'ग्राहक का नाम',
      contactNumber: 'संपर्क नंबर',
      leadSource: 'लीड स्रोत',
      campaignName: 'कैंपेन नाम',
      location: 'शहर / स्थान',
      executiveName: 'एग्जीक्यूटिव नाम',
      followUpDate: 'फॉलो-अप तारीख',
      sourceReport: 'स्रोत अनुसार रिपोर्ट',
      modelReport: 'मॉडल अनुसार रिपोर्ट',
      executiveReport: 'एग्जीक्यूटिव अनुसार रिपोर्ट',
    },
    eod: {
      title: 'दैनिक एंड-ऑफ-डे रिपोर्ट (EOD)',
      subtitle: 'आपके सहेजे गए कार्यों, सोशल मीडिया, विज्ञापनों और लीड्स से स्वतः तैयार रिपोर्ट',
      generateAiSummary: 'AI सारांश बनाएं',
      saveReport: 'ड्राफ्ट सहेजें',
      finalizeReport: 'रिपोर्ट फाइनल करें',
      achievements: '11. मुख्य उपलब्धियां',
      issuesChallenges: '12. समस्याएं और चुनौतियां',
      pendingTomorrow: '13. कल के लिए लंबित कार्य',
      overallPerformance: '14. आज का समग्र प्रदर्शन',
      aiSummaryTitle: 'AI कार्यकारी सारांश',
      savedReports: 'सहेजी गई EOD रिपोर्ट्स',
    },
    reports: {
      title: 'रिपोर्टिंग सेंटर',
      subtitle: 'सभी मार्केटिंग रिपोर्ट देखें, संपादित करें, प्रिंट करें और Excel / PDF में डाउनलोड करें',
      downloadCompleteMonthly: 'संपूर्ण मासिक एक्सेल वर्कबुक डाउनलोड करें (.xlsx)',
    },
    ai: {
      title: 'माई AI डिजिटल मैनेजर',
      subtitle: 'हिंदी, गुजराती या अंग्रेजी में बात करें — आपके वास्तविक डेटा से जुड़ा हुआ',
      placeholder: 'हिंदी, गुजराती या अंग्रेजी में पूछें (जैसे: "आज की फुल डे रिपोर्ट बनाओ")...',
      send: 'भेजें',
      confirmAction: 'पुष्टि करें और सहेजें',
      rejectAction: 'खारिज करें',
      actionExecuted: 'डेटाबेस में सहेजा गया',
    },
    settings: {
      title: 'सेटिंग्स और कस्टमाइज़ेशन',
      subtitle: 'डीलरशिप मास्टर्स, कस्टम मॉड्यूल, फ़ील्ड और बैकअप पर पूरा नियंत्रण',
      profileTab: 'प्रोफ़ाइल और डीलरशिप',
      mastersTab: 'मास्टर्स और श्रेणियां',
      modulesTab: 'मॉड्यूल और कस्टम फ़ील्ड',
      backupTab: 'बैकअप और रीस्टोर',
      exportBackup: 'पूर्ण JSON बैकअप डाउनलोड करें',
      importBackup: 'JSON बैकअप से रीस्टोर करें',
    },
  },
  gu: {
    appTitle: 'ડિજિટલ મેનેજર પ્રો',
    appSubtitle: 'AI સંચાલિત ડીલરશીપ માર્કેટિંગ સિસ્ટમ',
    nav: {
      dashboard: 'ડેશબોર્ડ',
      activities: 'દૈનિક કાર્યો',
      social: 'સોશિયલ મીડિયા',
      ads: 'મેટા અને ગૂગલ જાહેરાત',
      calendar: 'કન્ટેન્ટ કેલેન્ડર',
      leads: 'લીડ્સ અને પૂછપરછ',
      eod: 'દૈનિક EOD રિપોર્ટ',
      reports: 'રિપોર્ટિંગ સેન્ટર',
      ai: 'માય AI ડિજિટલ મેનેજર',
      settings: 'સેટિંગ્સ',
    },
    common: {
      add: 'નવું ઉમેરો',
      edit: 'ફેરફાર કરો',
      delete: 'કાઢી નાખો',
      duplicate: 'ડુપ્લિકેટ',
      save: 'સાચવો',
      cancel: 'રદ કરો',
      search: 'શોધો...',
      filter: 'ફિલ્ટર',
      all: 'બધું',
      exportExcel: 'એક્સેલ ડાઉનલોડ (.xlsx)',
      exportPdf: 'PDF ડાઉનલોડ',
      print: 'પ્રિન્ટ',
      copy: 'કોપી કરો',
      share: 'શેર કરો',
      date: 'તારીખ',
      status: 'સ્થિતિ',
      remarks: 'ટિપ્પણી',
      actions: 'ક્રિયાઓ',
      vehicleModel: 'વાહન મોડલ',
      department: 'વિભાગ',
      platform: 'પ્લેટફોર્મ',
      category: 'કેટેગરી',
      loading: 'ડેટા લોડ થઈ રહ્યો છે...',
      noRecords: 'પસંદ કરેલ ફિલ્ટર માટે કોઈ રેકોર્ડ મળ્યો નથી.',
      confirmDelete: 'શું તમે ખરેખર આ રેકોર્ડ કાઢી નાખવા માંગો છો?',
      demoDataBadge: 'ડેમો ડેટા',
      loadDemoData: 'સેમ્પલ ડીલરશીપ ડેટા લોડ કરો',
      clearDemoData: 'બધો ડેમો ડેટા દૂર કરો',
      signOut: 'સાઇન આઉટ',
      lightMode: 'લાઇટ',
      darkMode: 'ડાર્ક',
      today: 'આજે',
      thisWeek: 'આ અઠવાડિયું',
      thisMonth: 'આ મહિનો',
      customRange: 'કસ્ટમ તારીખ',
      from: 'થી',
      to: 'સુધી',
      total: 'કુલ',
      copied: 'ક્લિપબોર્ડ પર કોપી થયું',
      saved: 'સફળતાપૂર્વક સાચવ્યું',
    },
    auth: {
      welcomeTitle: 'ડિજિટલ મેનેજર પ્રો',
      welcomeDesc: 'તમારી ઓટોમોબાઇલ ડીલરશીપના દૈનિક ડિજિટલ માર્કેટિંગ કાર્યો, જાહેરાત બજેટ, લીડ ટ્રેકિંગ, ઓટોમેટિક EOD રિપોર્ટ અને ગુજરાતી/હિન્દી AI આસિસ્ટન્ટ એક જ જગ્યાએ મેનેજ કરો.',
      signInGoogle: 'Google વડે સાઇન ઇન કરો',
      securityNote: 'તમારો બધો ડેટા તમારા સુરક્ષિત Cloud Firestore એકાઉન્ટમાં ખાનગી રીતે સંગ્રહિત થાય છે.',
    },
    dashboard: {
      title: 'એક્ઝિક્યુટિવ માર્કેટિંગ ડેશબોર્ડ',
      subtitle: 'તમારા સાચવેલા રેકોર્ડ્સમાંથી લાઇવ કામગીરીનો સારાંશ',
      todayActivities: 'આજના કુલ કાર્યો',
      completedTasks: 'પૂર્ણ થયેલા કાર્યો',
      pendingTasks: 'બાકી કાર્યો',
      overdueTasks: 'વિલંબિત (Overdue) કાર્યો',
      socialPublished: 'પ્રકાશિત સોશિયલ પોસ્ટ',
      reelsCreated: 'રીલ્સ અને વિડિયો',
      metaAdsSpend: 'મેટા જાહેરાત ખર્ચ અને લીડ્સ',
      googleAdsSpend: 'ગૂગલ જાહેરાત ખર્ચ અને લીડ્સ',
      totalLeads: 'કુલ મળેલી લીડ્સ',
      whatsappEnquiries: 'વોટ્સએપ પૂછપરછ',
      totalBudget: 'કુલ માર્કેટિંગ બજેટ',
      amountSpent: 'ખર્ચાયેલી રકમ',
      remainingBudget: 'બાકી બજેટ',
      campaignPerformance: 'કેમ્પેઇન પ્રદર્શન',
      monthlyPerformance: 'માસિક માર્કેટિંગ પ્રદર્શન',
      leadSourceBreakdown: 'લીડ સ્ત્રોત વિશ્લેષણ',
      budgetUtilization: 'બજેટ વપરાશ',
      quickActions: 'ઝડપી કાર્યો',
    },
    activities: {
      title: 'દૈનિક કાર્ય વ્યવસ્થાપન',
      addTitle: 'નવું દૈનિક કાર્ય ઉમેરો',
      editTitle: 'કાર્ય સુધારો',
      activityName: 'કાર્યનું નામ',
      activityDate: 'કાર્યની તારીખ',
      description: 'વિગત',
      assignedPerson: 'જવાબદાર વ્યક્તિ',
      startTime: 'શરૂ સમય',
      endTime: 'સમાપ્તિ સમય',
      priority: 'પ્રાથમિકતા',
      attachment: 'અટેચમેન્ટ / ઇમેજ લિંક',
      addCategoryPrompt: 'નવી કેટેગરીનું નામ',
      dailyView: 'દૈનિક',
      weeklyView: 'સાપ્તાહિક',
      monthlyView: 'માસિક',
    },
    social: {
      title: 'સોશિયલ મીડિયા મેનેજમેન્ટ',
      addTitle: 'સોશિયલ મીડિયા પ્રવૃત્તિ ઉમેરો',
      contentType: 'કન્ટેન્ટ પ્રકાર / તબક્કો',
      caption: 'કેપ્શન',
      creativeAttachment: 'ક્રિએટિવ લિંક / ફાઇલ નામ',
      plannedDate: 'આયોજિત તારીખ',
      publishedDate: 'પ્રકાશન તારીખ',
      reach: 'રીચ (Reach)',
      engagement: 'એંગેજમેન્ટ',
      views: 'વ્યૂઝ',
    },
    ads: {
      title: 'મેટા અને ગૂગલ જાહેરાત મેનેજમેન્ટ',
      addTitle: 'નવું જાહેરાત કેમ્પેઇન ઉમેરો',
      campaignName: 'કેમ્પેઇનનું નામ',
      objective: 'કેમ્પેઇન હેતુ',
      targetLocation: 'લક્ષિત વિસ્તાર',
      dailyBudget: 'દૈનિક બજેટ (₹)',
      totalBudget: 'કુલ બજેટ (₹)',
      startDate: 'શરૂ તારીખ',
      endDate: 'અંતિમ તારીખ',
      amountSpent: 'ખર્ચાયેલી રકમ (₹)',
      reach: 'રીચ',
      impressions: 'ઇમ્પ્રેશન',
      clicks: 'ક્લિક્સ',
      whatsappEnquiries: 'વોટ્સએપ પૂછપરછ',
      leads: 'લીડ્સ',
      cpl: 'પ્રતિ લીડ ખર્ચ (CPL)',
      remainingBudget: 'બાકી બજેટ',
      ctr: 'CTR',
      apiStatusTitle: 'એડ પ્લેટફોર્મ સિંક આર્કિટેક્ચર',
      apiStatusDesc: 'મેન્યુઅલ એન્ટ્રી સક્રિય છે. ભવિષ્યમાં ઓફિશિયલ Meta અને Google Ads API જોડવા માટે તૈયાર—કોઈ નકલી લાઇવ ડેટા બતાવવામાં આવતો નથી.',
    },
    calendar: {
      title: 'કન્ટેન્ટ પ્લાનિંગ કેલેન્ડર',
      addTitle: 'નવો કન્ટેન્ટ પ્લાન ઉમેરો',
      topic: 'કન્ટેન્ટ વિષય',
      creativeType: 'ક્રિએટિવ પ્રકાર',
      publishingTime: 'પ્રકાશન સમય',
      calendarView: 'કેલેન્ડર',
      listView: 'યાદી',
      tableView: 'ટેબલ',
      dragHint: 'તારીખ બદલવા માટે કાર્ડને ડ્રેગ અને ડ્રોપ કરો',
    },
    leads: {
      title: 'લીડ અને પૂછપરછ મેનેજમેન્ટ',
      addTitle: 'નવી ગ્રાહક પૂછપરછ ઉમેરો',
      enquiryDate: 'પૂછપરછ તારીખ',
      customerName: 'ગ્રાહકનું નામ',
      contactNumber: 'સંપર્ક નંબર',
      leadSource: 'લીડ સ્ત્રોત',
      campaignName: 'કેમ્પેઇન નામ',
      location: 'શહેર / વિસ્તાર',
      executiveName: 'એક્ઝિક્યુટિવ નામ',
      followUpDate: 'ફોલો-અપ તારીખ',
      sourceReport: 'સ્ત્રોત મુજબ રિપોર્ટ',
      modelReport: 'મોડલ મુજબ રિપોર્ટ',
      executiveReport: 'એક્ઝિક્યુટિવ મુજબ રિપોર્ટ',
    },
    eod: {
      title: 'દૈનિક એન્ડ-ઓફ-ડે રિપોર્ટ (EOD)',
      subtitle: 'તમારા સાચવેલા કાર્યો, સોશિયલ મીડિયા, જાહેરાતો અને લીડ્સમાંથી આપમેળે બનેલ રિપોર્ટ',
      generateAiSummary: 'AI સારાંશ બનાવો',
      saveReport: 'ડ્રાફ્ટ સાચવો',
      finalizeReport: 'રિપોર્ટ ફાઇનલ કરો',
      achievements: '11. મુખ્ય સિદ્ધિઓ',
      issuesChallenges: '12. સમસ્યાઓ અને પડકારો',
      pendingTomorrow: '13. આવતીકાલ માટે બાકી કાર્યો',
      overallPerformance: '14. આજનું એકંદર પ્રદર્શન',
      aiSummaryTitle: 'AI એક્ઝિક્યુટિવ સારાંશ',
      savedReports: 'સાચવેલા EOD રિપોર્ટ્સ',
    },
    reports: {
      title: 'રિપોર્ટિંગ સેન્ટર',
      subtitle: 'તમામ માર્કેટિંગ રિપોર્ટ જુઓ, સુધારો, પ્રિન્ટ કરો અને Excel / PDF માં ડાઉનલોડ કરો',
      downloadCompleteMonthly: 'સંપૂર્ણ માસિક એક્સેલ વર્કબુક ડાઉનલોડ કરો (.xlsx)',
    },
    ai: {
      title: 'માય AI ડિજિટલ મેનેજર',
      subtitle: 'ગુજરાતી, હિન્દી અથવા અંગ્રેજીમાં વાત કરો — તમારા સાચા ડેટા સાથે જોડાયેલ',
      placeholder: 'ગુજરાતી, હિન્દી અથવા અંગ્રેજીમાં પૂછો (દા.ત. "આજનો ફુલ ડે રિપોર્ટ બનાવો")...',
      send: 'મોકલો',
      confirmAction: 'મંજૂર કરો અને સાચવો',
      rejectAction: 'રદ કરો',
      actionExecuted: 'ડેટાબેઝમાં સાચવ્યું',
    },
    settings: {
      title: 'સેટિંગ્સ અને કસ્ટમાઇઝેશન',
      subtitle: 'ડીલરશીપ માસ્ટર્સ, કસ્ટમ મોડ્યુલ્સ, ફીલ્ડ્સ અને બેકઅપ પર સંપૂર્ણ નિયંત્રણ',
      profileTab: 'પ્રોફાઇલ અને ડીલરશીપ',
      mastersTab: 'માસ્ટર્સ અને કેટેગરીઝ',
      modulesTab: 'મોડ્યુલ્સ અને કસ્ટમ ફીલ્ડ્સ',
      backupTab: 'બેકઅપ અને રિસ્ટોર',
      exportBackup: 'સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ કરો',
      importBackup: 'JSON બેકઅપમાંથી રિસ્ટોર કરો',
    },
  },
};
