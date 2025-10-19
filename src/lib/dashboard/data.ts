/**
 * Mock data for dashboard testing and development
 */

import type { Competitor, Report, Ad, AnalysisTask, AdInsight } from './types';

/**
 * Mock competitors data - French Legal Services companies
 */
export const mockCompetitors: Competitor[] = [
  {
    id: '1',
    name: 'Qonto',
    website: 'https://qonto.com',
    domain: 'qonto.com',
    status: 'Active',
    googleAdvertiserId: 'AR05318151651209510913',
    targetCountries: ['FR', 'DE', 'ES', 'IT'],
    targetLanguages: ['fr', 'de', 'es', 'it'],
    niche: 'Neobank',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T14:30:00Z',
    isMonitoring: true,
  },
  {
    id: '2',
    name: 'Dougs',
    website: 'https://dougs.fr',
    domain: 'dougs.fr',
    status: 'Active',
    googleAdvertiserId: 'AR06475486664209727489',
    targetCountries: ['FR'],
    targetLanguages: ['fr'],
    niche: 'Online Accounting',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T10:15:00Z',
    isMonitoring: true,
  },
  {
    id: '3',
    name: 'Contract Factory',
    website: 'https://contract-factory.com',
    domain: 'contract-factory.com',
    status: 'Active',
    googleAdvertiserId: 'AR05749297648251174913',
    targetCountries: ['FR'],
    targetLanguages: ['fr'],
    niche: 'Company Formation',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T16:45:00Z',
    isMonitoring: true,
  },
  {
    id: '4',
    name: 'Kandbaz',
    website: 'https://kandbaz.com',
    domain: 'kandbaz.com',
    status: 'Active',
    googleAdvertiserId: 'AR08763287374806384641',
    targetCountries: ['FR'],
    targetLanguages: ['fr'],
    niche: 'Company Formation Platform',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T08:20:00Z',
    isMonitoring: true,
  },
  {
    id: '5',
    name: 'Captain Contrat',
    website: 'https://captaincontrat.com',
    domain: 'captaincontrat.com',
    status: 'Active',
    googleAdvertiserId: 'AR05826905027230302209',
    targetCountries: ['FR'],
    targetLanguages: ['fr'],
    niche: 'Online Legal Platform',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T11:00:00Z',
    isMonitoring: true,
  },
  {
    id: '6',
    name: 'LegalPlace',
    website: 'https://legalplace.fr',
    domain: 'legalplace.fr',
    status: 'Active',
    googleAdvertiserId: 'AR07273534039263281153',
    targetCountries: ['FR'],
    targetLanguages: ['fr'],
    niche: 'Online Company Formation',
    industry: 'Legal Services',
    lastAnalysisDate: '2025-10-09T13:30:00Z',
    isMonitoring: true,
  },
];

/**
 * Mock reports data with varied types and statuses
 */
export const mockReports: Report[] = [
  {
    id: '1',
    name: 'Q4 2024 Competitive Analysis',
    date: '2024-12-15',
    type: 'Competitive Analysis',
    status: 'Published',
  },
  {
    id: '2',
    name: 'Holiday Season Market Research',
    date: '2024-12-10',
    type: 'Market Research',
    status: 'Published',
  },
  {
    id: '3',
    name: 'November Performance Report',
    date: '2024-12-01',
    type: 'Performance',
    status: 'Published',
  },
  {
    id: '4',
    name: 'Social Media Campaign Analysis',
    date: '2024-11-28',
    type: 'Custom',
    status: 'Published',
  },
  {
    id: '5',
    name: 'Competitor Product Launch Analysis',
    date: '2024-11-20',
    type: 'Competitive Analysis',
    status: 'Published',
  },
  {
    id: '6',
    name: 'Q4 Marketing Budget Allocation',
    date: '2024-11-15',
    type: 'Market Research',
    status: 'Archived',
  },
  {
    id: '7',
    name: 'October Performance Metrics',
    date: '2024-11-05',
    type: 'Performance',
    status: 'Published',
  },
  {
    id: '8',
    name: 'Industry Trend Analysis 2024',
    date: '2024-10-30',
    type: 'Market Research',
    status: 'Published',
  },
  {
    id: '9',
    name: 'Email Campaign Effectiveness',
    date: '2024-10-25',
    type: 'Custom',
    status: 'Draft',
  },
  {
    id: '10',
    name: 'Competitor Pricing Strategy Review',
    date: '2024-10-18',
    type: 'Competitive Analysis',
    status: 'Published',
  },
  {
    id: '11',
    name: 'September Performance Summary',
    date: '2024-10-05',
    type: 'Performance',
    status: 'Archived',
  },
  {
    id: '12',
    name: 'Market Share Evolution Q3',
    date: '2024-10-01',
    type: 'Market Research',
    status: 'Published',
  },
  {
    id: '13',
    name: 'Brand Awareness Study',
    date: '2024-09-22',
    type: 'Custom',
    status: 'Draft',
  },
  {
    id: '14',
    name: 'Digital Ad Spend Comparison',
    date: '2024-09-15',
    type: 'Competitive Analysis',
    status: 'Published',
  },
  {
    id: '15',
    name: 'August Performance Analysis',
    date: '2024-09-05',
    type: 'Performance',
    status: 'Archived',
  },
  {
    id: '16',
    name: 'Customer Acquisition Cost Study',
    date: '2024-08-28',
    type: 'Market Research',
    status: 'Published',
  },
  {
    id: '17',
    name: 'Competitor Feature Comparison',
    date: '2024-08-20',
    type: 'Competitive Analysis',
    status: 'Published',
  },
  {
    id: '18',
    name: 'SEO Performance Audit',
    date: '2024-08-15',
    type: 'Custom',
    status: 'Draft',
  },
  {
    id: '19',
    name: 'July Monthly Performance',
    date: '2024-08-05',
    type: 'Performance',
    status: 'Archived',
  },
  {
    id: '20',
    name: 'Target Audience Demographics',
    date: '2024-07-28',
    type: 'Market Research',
    status: 'Published',
  },
];

/**
 * Mock ads data with distribution across competitors and platforms
 */
export const mockAds: Ad[] = [
  // Competitor 1 - AdTech Solutions Inc.
  {
    id: 'ad-1',
    competitorId: '1',
    title: 'Transform Your Marketing with AI',
    description: 'Discover how AI-powered solutions can boost your ROI by 300%. Get started today!',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-12-15',
    firstSeenDate: '2024-12-15',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['marketing automation', 'AI marketing', 'ROI optimization'],
  },
  {
    id: 'ad-2',
    competitorId: '1',
    title: 'Free Demo: AdTech Platform',
    description: 'See how leading brands use AdTech Solutions to dominate their markets.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-1.jpg',
    detectedDate: '2024-12-10',
    firstSeenDate: '2024-12-10',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['B2B marketing', 'marketing platform', 'demo'],
  },
  {
    id: 'ad-3',
    competitorId: '1',
    title: 'Holiday Special: 50% Off First Year',
    description: 'Limited time offer for new customers. Transform your marketing strategy today!',
    platform: 'Google Display',
    imageUrl: '/placeholder-ad-2.jpg',
    detectedDate: '2024-11-25',
    firstSeenDate: '2024-11-25',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['marketing software', 'special offer'],
  },
  {
    id: 'ad-4',
    competitorId: '1',
    title: 'Case Study: How We Helped XYZ Corp',
    description: 'Learn how we increased their revenue by 250% in just 6 months.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-3.jpg',
    detectedDate: '2024-11-20',
    firstSeenDate: '2024-11-20',
    lastSeenDate: '2024-12-05',
    status: 'Paused',
    adType: 'video',
    targetKeywords: ['case study', 'success story'],
  },
  {
    id: 'ad-5',
    competitorId: '1',
    title: 'Webinar: Future of Marketing Tech',
    description: 'Join our free webinar with industry experts on December 28th.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-4.jpg',
    detectedDate: '2024-12-01',
    firstSeenDate: '2024-12-01',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'carousel',
    targetKeywords: ['webinar', 'marketing trends'],
  },

  // Competitor 2 - Digital Marketing Pro
  {
    id: 'ad-6',
    competitorId: '2',
    title: 'SEO Services That Actually Work',
    description: 'Get page 1 rankings in 90 days or your money back. Free consultation.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-12-18',
    firstSeenDate: '2024-12-18',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['SEO services', 'search rankings'],
  },
  {
    id: 'ad-7',
    competitorId: '2',
    title: 'Social Media Management Done Right',
    description: 'Let our experts handle your social presence while you focus on business.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-5.jpg',
    detectedDate: '2024-12-12',
    firstSeenDate: '2024-12-12',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['social media marketing', 'SMM'],
  },
  {
    id: 'ad-8',
    competitorId: '2',
    title: 'PPC Campaign Management',
    description: 'Maximize your ad spend with data-driven strategies. Book a free audit.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-6.jpg',
    detectedDate: '2024-11-30',
    firstSeenDate: '2024-11-30',
    lastSeenDate: '2024-12-15',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['PPC management', 'Google Ads'],
  },
  {
    id: 'ad-9',
    competitorId: '2',
    title: 'Content Marketing That Converts',
    description: 'Turn your blog into a lead generation machine. See how we do it.',
    platform: 'YouTube',
    imageUrl: '/placeholder-ad-7.jpg',
    detectedDate: '2024-11-15',
    firstSeenDate: '2024-11-15',
    lastSeenDate: '2024-11-20',
    status: 'Removed',
    adType: 'video',
    targetKeywords: ['content marketing', 'lead generation'],
  },

  // Competitor 3 - Campaign Masters
  {
    id: 'ad-10',
    competitorId: '3',
    title: 'Enterprise Marketing Platform',
    description: 'Built for scale. Trusted by Fortune 500 companies worldwide.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-8.jpg',
    detectedDate: '2024-12-16',
    firstSeenDate: '2024-12-16',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'carousel',
    targetKeywords: ['enterprise software', 'marketing platform'],
  },
  {
    id: 'ad-11',
    competitorId: '3',
    title: 'Automation That Scales',
    description: 'Run 10x more campaigns with half the team. See it in action.',
    platform: 'Google Display',
    imageUrl: '/placeholder-ad-9.jpg',
    detectedDate: '2024-12-08',
    firstSeenDate: '2024-12-08',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['marketing automation', 'campaign management'],
  },
  {
    id: 'ad-12',
    competitorId: '3',
    title: 'Multi-Channel Campaign Management',
    description: 'Manage all your channels from one powerful dashboard.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-11-28',
    firstSeenDate: '2024-11-28',
    lastSeenDate: '2024-12-18',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['multi-channel marketing', 'campaign software'],
  },

  // Competitor 4 - Analytics Guru
  {
    id: 'ad-13',
    competitorId: '4',
    title: 'Data-Driven Marketing Insights',
    description: 'Make smarter decisions with real-time analytics and AI predictions.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-12-19',
    firstSeenDate: '2024-12-19',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['marketing analytics', 'data insights'],
  },
  {
    id: 'ad-14',
    competitorId: '4',
    title: 'Predictive Analytics for Marketers',
    description: 'Know what will work before you launch. Try our AI-powered platform.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-10.jpg',
    detectedDate: '2024-12-14',
    firstSeenDate: '2024-12-14',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'video',
    targetKeywords: ['predictive analytics', 'AI marketing'],
  },
  {
    id: 'ad-15',
    competitorId: '4',
    title: 'Attribution Made Simple',
    description: 'Finally understand which channels drive real revenue.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-11.jpg',
    detectedDate: '2024-12-05',
    firstSeenDate: '2024-12-05',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['marketing attribution', 'ROI tracking'],
  },
  {
    id: 'ad-16',
    competitorId: '4',
    title: 'Free Analytics Audit',
    description: 'Discover hidden opportunities in your data. Book a free 30-min session.',
    platform: 'Google Display',
    imageUrl: '/placeholder-ad-12.jpg',
    detectedDate: '2024-11-22',
    firstSeenDate: '2024-11-22',
    lastSeenDate: '2024-12-10',
    status: 'Paused',
    adType: 'image',
    targetKeywords: ['free audit', 'analytics consultation'],
  },

  // Competitor 5 - AdVantage Group
  {
    id: 'ad-17',
    competitorId: '5',
    title: 'Strategic Marketing Consulting',
    description: '20+ years helping businesses grow through effective marketing.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-13.jpg',
    detectedDate: '2024-10-15',
    firstSeenDate: '2024-10-15',
    lastSeenDate: '2024-10-30',
    status: 'Removed',
    adType: 'image',
    targetKeywords: ['marketing consulting', 'strategy'],
  },
  {
    id: 'ad-18',
    competitorId: '5',
    title: 'Digital Transformation Services',
    description: 'Take your marketing into the digital age with our proven framework.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-10-10',
    firstSeenDate: '2024-10-10',
    lastSeenDate: '2024-10-25',
    status: 'Removed',
    adType: 'text',
    targetKeywords: ['digital transformation', 'marketing services'],
  },

  // More ads for Competitor 1
  {
    id: 'ad-19',
    competitorId: '1',
    title: 'ROI Dashboard Preview',
    description: 'See all your marketing metrics in one beautiful dashboard.',
    platform: 'Instagram',
    imageUrl: '/placeholder-ad-14.jpg',
    detectedDate: '2024-12-03',
    firstSeenDate: '2024-12-03',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['dashboard', 'analytics'],
  },
  {
    id: 'ad-20',
    competitorId: '1',
    title: 'Customer Success Stories',
    description: '500+ companies trust AdTech Solutions. Read their stories.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-15.jpg',
    detectedDate: '2024-11-18',
    firstSeenDate: '2024-11-18',
    lastSeenDate: '2024-12-15',
    status: 'Active',
    adType: 'carousel',
    targetKeywords: ['testimonials', 'customer success'],
  },

  // More ads for Competitor 2
  {
    id: 'ad-21',
    competitorId: '2',
    title: 'Email Marketing Masterclass',
    description: 'Free 5-day email course on building high-converting campaigns.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-16.jpg',
    detectedDate: '2024-12-07',
    firstSeenDate: '2024-12-07',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['email marketing', 'course'],
  },
  {
    id: 'ad-22',
    competitorId: '2',
    title: 'Local SEO Package',
    description: 'Dominate local search results. Special pricing for small businesses.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-11-25',
    firstSeenDate: '2024-11-25',
    lastSeenDate: '2024-12-18',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['local SEO', 'small business'],
  },

  // More ads for Competitor 3
  {
    id: 'ad-23',
    competitorId: '3',
    title: 'Integration Hub: 500+ Apps',
    description: 'Connect Campaign Masters with your entire marketing stack.',
    platform: 'YouTube',
    imageUrl: '/placeholder-ad-17.jpg',
    detectedDate: '2024-11-20',
    firstSeenDate: '2024-11-20',
    lastSeenDate: '2024-12-15',
    status: 'Active',
    adType: 'video',
    targetKeywords: ['integrations', 'API'],
  },
  {
    id: 'ad-24',
    competitorId: '3',
    title: 'Team Collaboration Features',
    description: 'Work together seamlessly with built-in approval workflows.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-18.jpg',
    detectedDate: '2024-11-10',
    firstSeenDate: '2024-11-10',
    lastSeenDate: '2024-12-10',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['team collaboration', 'workflow'],
  },

  // More ads for Competitor 4
  {
    id: 'ad-25',
    competitorId: '4',
    title: 'Real-Time Dashboard',
    description: 'Monitor all your KPIs in real-time with customizable widgets.',
    platform: 'Google Display',
    imageUrl: '/placeholder-ad-19.jpg',
    detectedDate: '2024-12-11',
    firstSeenDate: '2024-12-11',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['real-time analytics', 'KPI tracking'],
  },
  {
    id: 'ad-26',
    competitorId: '4',
    title: 'Competitive Intelligence Reports',
    description: 'Know exactly what your competitors are doing and stay ahead.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-20.jpg',
    detectedDate: '2024-11-28',
    firstSeenDate: '2024-11-28',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'carousel',
    targetKeywords: ['competitive intelligence', 'market analysis'],
  },

  // Additional variety across platforms
  {
    id: 'ad-27',
    competitorId: '1',
    title: 'Mobile-First Marketing',
    description: 'Reach customers where they are with our mobile-optimized platform.',
    platform: 'Instagram',
    imageUrl: '/placeholder-ad-21.jpg',
    detectedDate: '2024-11-05',
    firstSeenDate: '2024-11-05',
    lastSeenDate: '2024-11-15',
    status: 'Paused',
    adType: 'image',
    targetKeywords: ['mobile marketing', 'mobile-first'],
  },
  {
    id: 'ad-28',
    competitorId: '2',
    title: 'Influencer Marketing Services',
    description: 'Connect with the right influencers for your brand. Managed campaigns.',
    platform: 'Instagram',
    imageUrl: '/placeholder-ad-22.jpg',
    detectedDate: '2024-12-09',
    firstSeenDate: '2024-12-09',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'video',
    targetKeywords: ['influencer marketing', 'brand partnerships'],
  },
  {
    id: 'ad-29',
    competitorId: '3',
    title: 'A/B Testing Made Easy',
    description: 'Test everything. Optimize automatically with AI-powered insights.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-12-13',
    firstSeenDate: '2024-12-13',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['A/B testing', 'optimization'],
  },
  {
    id: 'ad-30',
    competitorId: '4',
    title: 'Custom Reports & Dashboards',
    description: 'Build exactly the reports your stakeholders need. No coding required.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-23.jpg',
    detectedDate: '2024-12-17',
    firstSeenDate: '2024-12-17',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['custom reports', 'business intelligence'],
  },

  // Additional ads for variety
  {
    id: 'ad-31',
    competitorId: '1',
    title: 'Black Friday Special',
    description: 'Biggest discount of the year! 60% off annual plans. Ends soon.',
    platform: 'Google Display',
    imageUrl: '/placeholder-ad-24.jpg',
    detectedDate: '2024-11-22',
    firstSeenDate: '2024-11-22',
    lastSeenDate: '2024-11-30',
    status: 'Removed',
    adType: 'image',
    targetKeywords: ['black friday', 'discount'],
  },
  {
    id: 'ad-32',
    competitorId: '2',
    title: 'Video Marketing Workshop',
    description: 'Learn to create engaging video content that converts viewers to customers.',
    platform: 'YouTube',
    imageUrl: '/placeholder-ad-25.jpg',
    detectedDate: '2024-11-12',
    firstSeenDate: '2024-11-12',
    lastSeenDate: '2024-12-12',
    status: 'Active',
    adType: 'video',
    targetKeywords: ['video marketing', 'workshop'],
  },
  {
    id: 'ad-33',
    competitorId: '3',
    title: 'Global Campaign Management',
    description: 'Launch campaigns in 40+ countries with localized messaging.',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-26.jpg',
    detectedDate: '2024-10-25',
    firstSeenDate: '2024-10-25',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['global marketing', 'localization'],
  },
  {
    id: 'ad-34',
    competitorId: '4',
    title: 'Customer Journey Analytics',
    description: 'Map and optimize every touchpoint in your customer journey.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-27.jpg',
    detectedDate: '2024-11-01',
    firstSeenDate: '2024-11-01',
    lastSeenDate: '2024-12-15',
    status: 'Active',
    adType: 'carousel',
    targetKeywords: ['customer journey', 'touchpoint analysis'],
  },
  {
    id: 'ad-35',
    competitorId: '1',
    title: 'API Documentation',
    description: 'Build custom integrations with our powerful API. Full documentation.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-10-20',
    firstSeenDate: '2024-10-20',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['API', 'developer tools'],
  },

  // Recent ads showing current activity
  {
    id: 'ad-36',
    competitorId: '2',
    title: 'New Year Marketing Plans',
    description: 'Start 2025 strong with a winning marketing strategy. Book now!',
    platform: 'LinkedIn',
    imageUrl: '/placeholder-ad-28.jpg',
    detectedDate: '2024-12-20',
    firstSeenDate: '2024-12-20',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['new year', '2025 planning'],
  },
  {
    id: 'ad-37',
    competitorId: '3',
    title: 'Year-End Performance Review',
    description: 'Get a free review of your 2024 marketing performance from our experts.',
    platform: 'Google Search',
    imageUrl: undefined,
    detectedDate: '2024-12-19',
    firstSeenDate: '2024-12-19',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'text',
    targetKeywords: ['performance review', 'marketing audit'],
  },
  {
    id: 'ad-38',
    competitorId: '4',
    title: 'Q1 2025 Planning Guide',
    description: 'Download our free guide to planning a successful Q1 marketing strategy.',
    platform: 'Facebook',
    imageUrl: '/placeholder-ad-29.jpg',
    detectedDate: '2024-12-18',
    firstSeenDate: '2024-12-18',
    lastSeenDate: '2024-12-20',
    status: 'Active',
    adType: 'image',
    targetKeywords: ['Q1 planning', 'marketing guide'],
  },
];

/**
 * Mock analysis tasks data
 */
export const mockAnalysisTasks: AnalysisTask[] = [
  {
    id: 'task-1',
    competitorId: '1',
    type: 'full-scan',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-11-01',
      dateRangeEnd: '2024-11-30',
      platforms: ['Google Search', 'LinkedIn', 'Facebook'],
    },
    startDate: '2024-12-01T10:00:00Z',
    endDate: '2024-12-01T10:45:00Z',
    progress: 100,
    results: 'Found 8 active ads across 3 platforms. Detected increased LinkedIn activity.',
  },
  {
    id: 'task-2',
    competitorId: '1',
    type: 'keyword-analysis',
    status: 'completed',
    parameters: {
      keywords: ['marketing automation', 'AI marketing', 'ROI optimization'],
      platforms: ['Google Search'],
    },
    startDate: '2024-12-10T14:00:00Z',
    endDate: '2024-12-10T14:20:00Z',
    progress: 100,
    results: 'Competitor heavily targeting "AI marketing" and "ROI optimization" keywords.',
  },
  {
    id: 'task-3',
    competitorId: '1',
    type: 'creative-analysis',
    status: 'running',
    parameters: {
      dateRangeStart: '2024-12-01',
      dateRangeEnd: '2024-12-20',
      platforms: ['Google Display', 'Facebook', 'Instagram'],
    },
    startDate: '2024-12-20T09:00:00Z',
    progress: 65,
  },
  {
    id: 'task-4',
    competitorId: '2',
    type: 'full-scan',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-11-15',
      dateRangeEnd: '2024-12-15',
      platforms: ['Google Search', 'Facebook', 'YouTube'],
    },
    startDate: '2024-12-15T11:00:00Z',
    endDate: '2024-12-15T11:30:00Z',
    progress: 100,
    results: 'Detected 9 ads. Strong focus on service-based offerings and free consultations.',
  },
  {
    id: 'task-5',
    competitorId: '2',
    type: 'strategy-review',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-09-01',
      dateRangeEnd: '2024-12-15',
    },
    startDate: '2024-12-16T13:00:00Z',
    endDate: '2024-12-16T14:00:00Z',
    progress: 100,
    results: 'Strategy shift detected in November: increased emphasis on free resources and educational content.',
  },
  {
    id: 'task-6',
    competitorId: '3',
    type: 'full-scan',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-12-01',
      dateRangeEnd: '2024-12-15',
      platforms: ['LinkedIn', 'Google Display', 'Google Search'],
    },
    startDate: '2024-12-15T15:00:00Z',
    endDate: '2024-12-15T15:40:00Z',
    progress: 100,
    results: 'Found 6 ads with enterprise-focused messaging. Heavy LinkedIn presence.',
  },
  {
    id: 'task-7',
    competitorId: '3',
    type: 'keyword-analysis',
    status: 'pending',
    parameters: {
      keywords: ['enterprise software', 'marketing automation', 'campaign management'],
      platforms: ['Google Search', 'LinkedIn'],
    },
    startDate: '2024-12-21T10:00:00Z',
    progress: 0,
  },
  {
    id: 'task-8',
    competitorId: '4',
    type: 'full-scan',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-11-20',
      dateRangeEnd: '2024-12-20',
      platforms: ['Google Search', 'LinkedIn', 'Facebook', 'Google Display'],
    },
    startDate: '2024-12-20T08:00:00Z',
    endDate: '2024-12-20T08:50:00Z',
    progress: 100,
    results: 'Detected 8 ads with strong focus on analytics and data-driven messaging.',
  },
  {
    id: 'task-9',
    competitorId: '4',
    type: 'creative-analysis',
    status: 'failed',
    parameters: {
      dateRangeStart: '2024-11-01',
      dateRangeEnd: '2024-11-30',
      platforms: ['YouTube', 'Facebook'],
    },
    startDate: '2024-12-05T16:00:00Z',
    endDate: '2024-12-05T16:10:00Z',
    progress: 25,
    errorMessage: 'Rate limit exceeded on Facebook API. Retry scheduled.',
  },
  {
    id: 'task-10',
    competitorId: '5',
    type: 'full-scan',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-10-01',
      dateRangeEnd: '2024-10-31',
      platforms: ['LinkedIn', 'Google Search'],
    },
    startDate: '2024-11-01T12:00:00Z',
    endDate: '2024-11-01T12:25:00Z',
    progress: 100,
    results: 'Only 2 ads detected. Low activity level. Competitor may have paused campaigns.',
  },
  {
    id: 'task-11',
    competitorId: '1',
    type: 'strategy-review',
    status: 'completed',
    parameters: {
      dateRangeStart: '2024-09-01',
      dateRangeEnd: '2024-12-20',
    },
    startDate: '2024-12-18T10:00:00Z',
    endDate: '2024-12-18T11:30:00Z',
    progress: 100,
    results: 'Clear seasonal strategy: ramped up promotional offers in November-December. Increased video content.',
  },
];

/**
 * Mock ad insights data
 */
export const mockAdInsights: AdInsight[] = [
  // Competitor 1 insights
  {
    id: 'insight-1',
    competitorId: '1',
    metricName: 'Ads per week',
    value: 4.2,
    previousValue: 2.8,
    trend: 'up',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-2',
    competitorId: '1',
    metricName: 'Average ad lifespan (days)',
    value: 35,
    previousValue: 42,
    trend: 'down',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-3',
    competitorId: '1',
    metricName: 'Promotional message percentage',
    value: 60,
    previousValue: 45,
    trend: 'up',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-4',
    competitorId: '1',
    metricName: 'Educational content percentage',
    value: 25,
    previousValue: 35,
    trend: 'down',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-5',
    competitorId: '1',
    metricName: 'Estimated monthly ad spend',
    value: 45000,
    previousValue: 38000,
    trend: 'up',
    period: 'last-30-days',
    category: 'budget',
  },
  {
    id: 'insight-6',
    competitorId: '1',
    metricName: 'LinkedIn focus percentage',
    value: 35,
    previousValue: 20,
    trend: 'up',
    period: 'Q4-2024',
    category: 'strategy',
  },

  // Competitor 2 insights
  {
    id: 'insight-7',
    competitorId: '2',
    metricName: 'Ads per week',
    value: 3.5,
    previousValue: 3.2,
    trend: 'up',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-8',
    competitorId: '2',
    metricName: 'Average ad lifespan (days)',
    value: 28,
    previousValue: 25,
    trend: 'up',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-9',
    competitorId: '2',
    metricName: 'Free consultation offers',
    value: 55,
    previousValue: 30,
    trend: 'up',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-10',
    competitorId: '2',
    metricName: 'Service-focused messaging',
    value: 70,
    previousValue: 68,
    trend: 'stable',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-11',
    competitorId: '2',
    metricName: 'Estimated monthly ad spend',
    value: 28000,
    previousValue: 25000,
    trend: 'up',
    period: 'last-30-days',
    category: 'budget',
  },

  // Competitor 3 insights
  {
    id: 'insight-12',
    competitorId: '3',
    metricName: 'Ads per week',
    value: 2.8,
    previousValue: 2.5,
    trend: 'up',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-13',
    competitorId: '3',
    metricName: 'Enterprise messaging percentage',
    value: 85,
    previousValue: 80,
    trend: 'up',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-14',
    competitorId: '3',
    metricName: 'LinkedIn ad percentage',
    value: 45,
    previousValue: 40,
    trend: 'up',
    period: 'last-30-days',
    category: 'strategy',
  },
  {
    id: 'insight-15',
    competitorId: '3',
    metricName: 'Estimated monthly ad spend',
    value: 62000,
    previousValue: 58000,
    trend: 'up',
    period: 'last-30-days',
    category: 'budget',
  },

  // Competitor 4 insights
  {
    id: 'insight-16',
    competitorId: '4',
    metricName: 'Ads per week',
    value: 3.8,
    previousValue: 3.5,
    trend: 'up',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-17',
    competitorId: '4',
    metricName: 'Data-driven messaging percentage',
    value: 90,
    previousValue: 85,
    trend: 'up',
    period: 'last-30-days',
    category: 'messaging',
  },
  {
    id: 'insight-18',
    competitorId: '4',
    metricName: 'Analytics focus percentage',
    value: 75,
    previousValue: 70,
    trend: 'up',
    period: 'Q4-2024',
    category: 'strategy',
  },
  {
    id: 'insight-19',
    competitorId: '4',
    metricName: 'Estimated monthly ad spend',
    value: 52000,
    previousValue: 48000,
    trend: 'up',
    period: 'last-30-days',
    category: 'budget',
  },

  // Competitor 5 insights
  {
    id: 'insight-20',
    competitorId: '5',
    metricName: 'Ads per week',
    value: 0.3,
    previousValue: 1.2,
    trend: 'down',
    period: 'last-30-days',
    category: 'frequency',
  },
  {
    id: 'insight-21',
    competitorId: '5',
    metricName: 'Campaign activity level',
    value: 10,
    previousValue: 45,
    trend: 'down',
    period: 'last-30-days',
    category: 'strategy',
  },
  {
    id: 'insight-22',
    competitorId: '5',
    metricName: 'Estimated monthly ad spend',
    value: 5000,
    previousValue: 18000,
    trend: 'down',
    period: 'last-30-days',
    category: 'budget',
  },

  // Additional strategic insights
  {
    id: 'insight-23',
    competitorId: '1',
    metricName: 'Video ad adoption rate',
    value: 30,
    previousValue: 15,
    trend: 'up',
    period: 'Q4-2024',
    category: 'strategy',
  },
  {
    id: 'insight-24',
    competitorId: '2',
    metricName: 'Educational content focus',
    value: 45,
    previousValue: 25,
    trend: 'up',
    period: 'Q4-2024',
    category: 'strategy',
  },
  {
    id: 'insight-25',
    competitorId: '3',
    metricName: 'Multi-platform campaign rate',
    value: 65,
    previousValue: 55,
    trend: 'up',
    period: 'Q4-2024',
    category: 'strategy',
  },
  {
    id: 'insight-26',
    competitorId: '4',
    metricName: 'Predictive analytics messaging',
    value: 50,
    previousValue: 30,
    trend: 'up',
    period: 'Q4-2024',
    category: 'messaging',
  },
];

/**
 * Helper function to get competitor by ID
 */
export function getCompetitorById(id: string): Competitor | undefined {
  return mockCompetitors.find((competitor) => competitor.id === id);
}

/**
 * Helper function to get ads by competitor ID (from API)
 *
 * IMPORTANT: This function fetches data from /api/ads which internally queries the normalized schema
 * (ad_creatives, ad_variations, ad_region_stats) and returns data in the legacy Ad format.
 * The returned Ad objects include populated `variations` and `regionStats` arrays with enhanced data.
 *
 * @param id - Competitor ID
 * @returns Promise<Ad[]> - Array of ads with populated variations and regionStats
 */
export async function getAdsByCompetitorId(id: string): Promise<Ad[]> {
  try {
    const response = await fetch(`/api/ads?competitorId=${id}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch ads: ${response.statusText}`);
    }
    const data = await response.json();
    return data.ads || [];
  } catch (error) {
    console.error('Error fetching ads:', error);
    return [];
  }
}

/**
 * Helper function to get analysis tasks by competitor ID (from API)
 */
export async function getTasksByCompetitorId(id: string): Promise<AnalysisTask[]> {
  try {
    const response = await fetch(`/api/analysis-tasks?competitorId=${id}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch tasks: ${response.statusText}`);
    }
    const data = await response.json();
    return data.tasks || [];
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }
}

/**
 * Helper function to get insights by competitor ID (from API)
 */
export async function getInsightsByCompetitorId(id: string): Promise<AdInsight[]> {
  try {
    const response = await fetch(`/api/ad-insights?competitorId=${id}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch insights: ${response.statusText}`);
    }
    const data = await response.json();
    return data.insights || [];
  } catch (error) {
    console.error('Error fetching insights:', error);
    return [];
  }
}

/**
 * Helper function to get reports by competitor ID
 * Note: This is a simple implementation based on competitor name matching
 * In a real application, Report type should have a competitorId field
 */
export function getReportsByCompetitorId(id: string): Report[] {
  const competitor = getCompetitorById(id);
  if (!competitor) return [];

  // Simple matching based on report names containing competitor-related keywords
  // In production, Report should have a competitorId field
  const competitorKeywords = competitor.name.toLowerCase().split(' ');
  return mockReports.filter((report) => {
    const reportName = report.name.toLowerCase();
    return competitorKeywords.some((keyword) =>
      keyword.length > 3 && reportName.includes(keyword)
    );
  }).slice(0, 5); // Return max 5 reports
}

/**
 * Helper function to get reports by competitor ID from API
 * Fetches real reports from the /api/reports endpoint
 *
 * @param competitorId - Competitor ID to filter reports by
 * @param limit - Maximum number of reports to fetch (default: 10)
 * @returns Promise<Report[]> - Array of reports with full details
 */
export async function getReportsByCompetitorIdFromAPI(
  competitorId: string,
  limit: number = 10
): Promise<Report[]> {
  try {
    const params = new URLSearchParams({
      competitorId,
      limit: limit.toString(),
      orderBy: 'date',
      orderDirection: 'desc',
    });

    const response = await fetch(`/api/reports?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch reports: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch reports');
    }

    return data.reports || [];
  } catch (error) {
    console.error('[getReportsByCompetitorIdFromAPI] Error fetching reports:', error);
    return [];
  }
}
