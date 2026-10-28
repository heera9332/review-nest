export interface NavLink {
  label: string
  href: string
}

export const NAV_LINKS: NavLink[] = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Product Preview', href: '#product-preview' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
]

export interface ValueBenefit {
  title: string
  description: string
  iconName: 'Share2' | 'Palette' | 'SlidersHorizontal'
}

export const VALUE_BENEFITS: ValueBenefit[] = [
  {
    title: 'Easy-to-share review pages',
    description:
      'Distribute clean, mobile-optimized review links through WhatsApp, direct email, QR codes, or SMS with zero customer friction.',
    iconName: 'Share2',
  },
  {
    title: 'Custom branding for each business',
    description:
      'Personalize every review destination with custom logos, business descriptions, brand accents, and direct Google review links.',
    iconName: 'Palette',
  },
  {
    title: 'Simple business and page management',
    description:
      'Configure business settings, update destination URLs, and monitor active pages from a straightforward, centralized control panel.',
    iconName: 'SlidersHorizontal',
  },
]

export interface FeatureItem {
  title: string
  description: string
  badge: string
  iconName: 'Layout' | 'Send' | 'Settings' | 'Building2' | 'Code2' | 'ShieldCheck'
}

export const FEATURES: FeatureItem[] = [
  {
    title: 'Custom Business Pages',
    description:
      'Create branded pages with your business name, logo, banner, and review destination.',
    badge: 'Branding',
    iconName: 'Layout',
  },
  {
    title: 'Simple Review Sharing',
    description:
      'Share public page links through WhatsApp, email, QR codes, or your website.',
    badge: 'Distribution',
    iconName: 'Send',
  },
  {
    title: 'Easy Management',
    description:
      'Manage business information and review page settings from one dashboard.',
    badge: 'Operations',
    iconName: 'Settings',
  },
  {
    title: 'Multiple Businesses',
    description:
      'Manage multiple business profiles under one account, subject to account permissions.',
    badge: 'Multi-Tenant',
    iconName: 'Building2',
  },
  {
    title: 'Embeddable Pages',
    description:
      'Embed review pages on existing websites using a generated iframe snippet.',
    badge: 'Integrations',
    iconName: 'Code2',
  },
  {
    title: 'Centralized Administration',
    description:
      'Give platform administrators tools to manage client accounts and business pages.',
    badge: 'Governance',
    iconName: 'ShieldCheck',
  },
]

export interface StepItem {
  step: string
  title: string
  description: string
  highlight: string
}

export const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Create account & add business',
    description:
      'Sign up to the platform and add your business profile with your business name, logo, and core details.',
    highlight: 'Quick setup in minutes',
  },
  {
    step: '02',
    title: 'Customize page & connect Google URL',
    description:
      'Add your branding preferences and connect your official Google Review direct destination URL.',
    highlight: 'Direct Google integration',
  },
  {
    step: '03',
    title: 'Share page with customers',
    description:
      'Distribute your clean page link or printable QR code to customers so they can share genuine feedback.',
    highlight: 'Zero login required for clients',
  },
]

export interface BusinessItem {
  id: string
  name: string
  category: string
  slug: string
  status: 'Active' | 'Draft'
  googleConnected: boolean
  lastUpdated: string
  reviewClicks: number
}

export const SAMPLE_BUSINESSES: BusinessItem[] = [
  {
    id: 'b-01',
    name: 'Apex Physio & Wellness',
    category: 'Healthcare & Wellness',
    slug: 'apex-physio',
    status: 'Active',
    googleConnected: true,
    lastUpdated: '10 mins ago',
    reviewClicks: 142,
  },
  {
    id: 'b-02',
    name: 'Blue Harbour Coffee Co.',
    category: 'Food & Hospitality',
    slug: 'blue-harbour',
    status: 'Active',
    googleConnected: true,
    lastUpdated: 'Yesterday',
    reviewClicks: 89,
  },
  {
    id: 'b-03',
    name: 'Kestrel Architectural Studio',
    category: 'Professional Services',
    slug: 'kestrel-studio',
    status: 'Draft',
    googleConnected: false,
    lastUpdated: '3 days ago',
    reviewClicks: 0,
  },
]

export interface PricingPlan {
  name: string
  tagline: string
  badge?: string
  statusNote: string
  isPopular?: boolean
  features: string[]
  ctaText: string
  ctaHref: string
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: 'Free',
    tagline: 'Ideal for single-location businesses getting started with customer feedback.',
    statusNote: 'Configurable tier • Free during early access',
    features: [
      '1 Business profile',
      'Branded public review page',
      'Google Review direct redirect',
      'Standard QR code download',
      'Mobile-responsive layout',
      'Community & email support',
    ],
    ctaText: 'Get Started Free',
    ctaHref: '/signup',
  },
  {
    name: 'Pro',
    tagline: 'For growing businesses requiring custom branding and multi-channel sharing.',
    badge: 'Recommended',
    statusNote: 'Configurable tier • Pricing structure in setup',
    isPopular: true,
    features: [
      'Up to 5 Business profiles',
      'Custom branding & logo uploads',
      'Embeddable website iframe snippet',
      'WhatsApp & email share presets',
      'High-resolution vector QR codes',
      'Priority email support',
    ],
    ctaText: 'Start with Pro',
    ctaHref: '/signup',
  },
  {
    name: 'Business',
    tagline: 'For agencies and multi-brand operators managing numerous client locations.',
    statusNote: 'Configurable tier • Custom agency quota',
    features: [
      'Unlimited business profiles',
      'Multi-tenant client organization',
      'Granular team & client permissions',
      'Centralized administration tools',
      'Custom review destination routing',
      'Dedicated onboarding assistance',
    ],
    ctaText: 'Inquire for Business',
    ctaHref: '/signup',
  },
]

export interface FaqItem {
  question: string
  answer: string
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is ReviewNest?',
    answer:
      'ReviewNest is a multi-tenant SaaS platform that helps businesses, agencies, and service providers create dedicated, branded review pages. It gives customers a streamlined path to submit feedback and directs them to your official Google Review link without friction.',
  },
  {
    question: 'How do I create a review page?',
    answer:
      'Once you sign in to your dashboard, click "Create Business", enter your business name and details, upload your logo, and paste your Google Review URL. ReviewNest immediately generates your dedicated page link and QR code.',
  },
  {
    question: 'Can I manage multiple businesses?',
    answer:
      'Yes. ReviewNest is engineered as a multi-tenant platform. Depending on your account setup and permissions, you can manage multiple independent business profiles, distinct branding, and unique review destination links under one login.',
  },
  {
    question: 'Can I share my review page on WhatsApp?',
    answer:
      'Yes. Every review page generates a clean public URL and a pre-configured share link suitable for WhatsApp chats, customer service follow-ups, SMS, or automated order confirmation emails.',
  },
  {
    question: 'Can I embed the page on my website?',
    answer:
      'Yes. ReviewNest generates a clean HTML iframe snippet for every published review page. You can paste this snippet into WordPress, Webflow, Shopify, or any custom website to collect feedback natively.',
  },
  {
    question: 'Do customers need an account to submit feedback?',
    answer:
      'No. Customers visiting your public review page do not need to create an account or sign in to ReviewNest. They simply view your branded page and click to leave a review on Google.',
  },
]
