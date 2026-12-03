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

export interface SandboxPrompt {
  locale: 'en' | 'hi' | 'es'
  localeLabel: string
  reviews: string[]
}

export interface SandboxBusiness {
  id: string
  name: string
  initials: string
  category: string
  location: string
  slug: string
  accentColor: string
  accentBg: string
  description: string
  googleClicks: number
  qrScans: number
  prompts: SandboxPrompt[]
}

export const SANDBOX_BUSINESSES: SandboxBusiness[] = [
  {
    id: 'apex',
    name: 'Apex Physio & Wellness',
    initials: 'AP',
    category: 'Healthcare Clinic',
    location: 'Bengaluru',
    slug: 'apex-physio',
    accentColor: '#4f46e5',
    accentBg: 'from-indigo-500 to-indigo-700',
    description: 'Sports physiotherapy & posture rehabilitation clinic trusted by 2,400+ patients.',
    googleClicks: 142,
    qrScans: 88,
    prompts: [
      {
        locale: 'en',
        localeLabel: 'English',
        reviews: [
          'Dr. Mehta and the physiotherapy team explained every recovery step clearly. My shoulder mobility improved in just three sessions.',
          'Clean clinic, punctual appointments, and genuine care. Easily the best rehab center in the neighborhood.',
        ],
      },
      {
        locale: 'hi',
        localeLabel: 'हिन्दी',
        reviews: [
          'डॉ. मेहता और उनकी टीम का व्यवहार बहुत अच्छा है। सिर्फ तीन सेशन में मेरे कंधे के दर्द में काफी आराम मिला।',
          'क्लिनिक बहुत साफ-सुथरा है और समय की पूरी पाबंदी रहती है। बहुत बढ़िया अनुभव रहा।',
        ],
      },
      {
        locale: 'es',
        localeLabel: 'Español',
        reviews: [
          'El equipo médico fue muy atento y profesional. Mi recuperación fue mucho más rápida de lo esperado.',
          'Clínica impecable, citas puntuales y un trato humano excelente. Totalmente recomendado.',
        ],
      },
    ],
  },
  {
    id: 'harbour',
    name: 'Blue Harbour Coffee Co.',
    initials: 'BH',
    category: 'Cafe & Roastery',
    location: 'Mumbai',
    slug: 'blue-harbour',
    accentColor: '#0284c7',
    accentBg: 'from-sky-500 to-blue-700',
    description: 'Single-origin pour-overs, sourdough toast, and warm coastal hospitality.',
    googleClicks: 218,
    qrScans: 164,
    prompts: [
      {
        locale: 'en',
        localeLabel: 'English',
        reviews: [
          'The Chikmagalur pour-over and avocado sourdough are unbeatable. Fast Wi-Fi and calm morning playlist too.',
          'Super friendly baristas who actually remember your order. My favorite spot to work or catch up with friends.',
        ],
      },
      {
        locale: 'hi',
        localeLabel: 'हिन्दी',
        reviews: [
          'यहाँ की कॉफी और फ्रेश बेक्ड क्रोइसैंट लाजवाब हैं। माहौल बहुत शांत और काम करने के लिए बेहतरीन है।',
          'स्टाफ बहुत विनम्र है और सर्विस काफी तेज है। दोस्तों के साथ आने के लिए शानदार जगह।',
        ],
      },
      {
        locale: 'es',
        localeLabel: 'Español',
        reviews: [
          'El café de especialidad tiene un sabor increíble y el ambiente es perfecto para pasar la mañana.',
          'Baristas muy amables y repostería recién horneada. Sin duda volveré pronto.',
        ],
      },
    ],
  },
  {
    id: 'atelier',
    name: 'Kestrel Dental Studio',
    initials: 'KD',
    category: 'Dental & Smile Care',
    location: 'Pune',
    slug: 'kestrel-dental',
    accentColor: '#059669',
    accentBg: 'from-emerald-500 to-teal-700',
    description: 'Painless cosmetic dentistry, aligners, and preventive family dental care.',
    googleClicks: 96,
    qrScans: 57,
    prompts: [
      {
        locale: 'en',
        localeLabel: 'English',
        reviews: [
          'Zero waiting time and completely painless scaling. They walked me through my X-rays on screen before starting.',
          'Warm, anxiety-free atmosphere from reception to chair. Transparent pricing with no surprise add-ons.',
        ],
      },
      {
        locale: 'hi',
        localeLabel: 'हिन्दी',
        reviews: [
          'बिना किसी दर्द के पूरा ट्रीटमेंट हो गया। डॉक्टर ने हर बात बहुत आराम से समझाई।',
          'बहुत ही आधुनिक क्लिनिक और साफ-सफाई का पूरा ध्यान। परिवार के लिए भरोसेमंद जगह।',
        ],
      },
      {
        locale: 'es',
        localeLabel: 'Español',
        reviews: [
          'Atención sin esperas y tratamiento totalmente indoloro. Explican cada paso con mucha claridad.',
          'Instalaciones modernas, precios transparentes y un equipo muy amable.',
        ],
      },
    ],
  },
]

export interface ValueBenefit {
  id: 'routing' | 'branding' | 'multichannel'
  title: string
  description: string
  metric: string
  iconName: 'ShieldCheck' | 'Palette' | 'QrCode'
}

export const VALUE_BENEFITS: ValueBenefit[] = [
  {
    id: 'routing',
    title: 'Smart 1–3★ vs 4–5★ Routing',
    description:
      'Happy 4–5★ customers get pre-written prompts and jump straight to Google. 1–3★ ratings open a private feedback form sent only to your inbox.',
    metric: 'Protects public rating',
    iconName: 'ShieldCheck',
  },
  {
    id: 'branding',
    title: 'Multi-Language Branded Pages',
    description:
      'Customize logos, banners, accent colors, and pre-written review prompts across 14 languages so every customer can express themselves effortlessly.',
    metric: '14 locales supported',
    iconName: 'Palette',
  },
  {
    id: 'multichannel',
    title: 'QR Standees, NFC & Embeds',
    description:
      'Print high-resolution tabletop QR cards, tap-to-review NFC standees, share via WhatsApp, or embed directly into your website.',
    metric: 'Print, tap, or link',
    iconName: 'QrCode',
  },
]

export interface FeatureItem {
  id: string
  title: string
  description: string
  badge: string
  detail: string
  iconName: 'ShieldAlert' | 'Languages' | 'QrCode' | 'Code2' | 'Building2' | 'BarChart3'
}

export const FEATURES: FeatureItem[] = [
  {
    id: 'shield',
    title: 'Private Feedback Shield',
    description:
      'Ratings under 4 stars automatically switch to an internal resolution form so you fix service issues privately before they hit Google.',
    badge: 'Smart Routing',
    detail: '1–3★ → Private Inbox • 4–5★ → Google',
    iconName: 'ShieldAlert',
  }, 
  {
    id: 'qr-nfc',
    title: 'Print Cards & NFC Hardware',
    description:
      'Download 1024px QR PNGs, vector SVGs, or ready-to-print A6 counter stand cards—or order pre-programmed NFC acrylic standees from our shop.',
    badge: 'Offline → Online',
    detail: 'Tracks ?source=qr scans automatically',
    iconName: 'QrCode',
  },
  {
    id: 'embed',
    title: 'Embeddable Website Widget',
    description:
      'Drop a clean responsive iframe snippet onto WordPress, Webflow, Shopify, or custom sites to turn website traffic into verified Google reviews.',
    badge: 'Integrations',
    detail: '/embed/[slug] • Copy & paste snippet',
    iconName: 'Code2',
  },
  {
    id: 'multi-tenant',
    title: 'Multi-Location Management',
    description:
      'Operate one flagship store or dozens of client branches under a single login with isolated data, verified badges, and per-location themes.',
    badge: 'Multi-Tenant',
    detail: 'Bulk business & review CSV import',
    iconName: 'Building2',
  },
  {
    id: 'analytics',
    title: 'Funnel Conversion Analytics',
    description:
      'Track unique page views, QR scans, star ratings, Google redirect clicks, and private feedback submissions per business in real time.',
    badge: 'Telemetry',
    detail: 'Views → Ratings → Google Clicks',
    iconName: 'BarChart3',
  },
]

export interface StepItem {
  step: string
  title: string
  description: string
  highlight: string
  previewTitle: string
  previewDetail: string
  sampleSlug: string
}

export const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Create your business profile',
    description:
      'Add your business name, logo, banner, brand accent color, and Google Review destination link—or bulk-import locations in seconds.',
    highlight: 'Setup takes under 2 minutes',
    previewTitle: 'Brand & Google URL Connected',
    previewDetail: 'Verified slug live at reviewnest.app/your-brand with custom accent palette.',
    sampleSlug: 'apex-physio',
  },
  {
    step: '02',
    title: 'Load prompts & set routing',
    description:
      'Add helpful starter review templates across multiple languages and enable smart star routing so 1–3★ feedback stays in your private inbox.',
    highlight: 'Zero blank-page friction for customers',
    previewTitle: 'Smart Routing & Prompt Engine',
    previewDetail: '4–5★ copies prompt & opens Google; 1–3★ captures private resolution details.',
    sampleSlug: 'blue-harbour',
  },
  {
    step: '03',
    title: 'Share QR, NFC, WhatsApp or Embed',
    description:
      'Place an NFC standee or printed QR tent card at checkout, send your link over WhatsApp after service, and watch real conversion stats climb.',
    highlight: 'No app or customer sign-in needed',
    previewTitle: 'Omnichannel Collection Live',
    previewDetail: 'Track QR scans, web clicks, and embed conversions in one dashboard.',
    sampleSlug: 'kestrel-dental',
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
  views: number
  reviewClicks: number
  qrScans: number
  privateCount: number
  primaryColor: string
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
    views: 312,
    reviewClicks: 142,
    qrScans: 88,
    privateCount: 4,
    primaryColor: '#4f46e5',
  },
  {
    id: 'b-02',
    name: 'Blue Harbour Coffee Co.',
    category: 'Food & Hospitality',
    slug: 'blue-harbour',
    status: 'Active',
    googleConnected: true,
    lastUpdated: '2 hours ago',
    views: 490,
    reviewClicks: 218,
    qrScans: 164,
    privateCount: 7,
    primaryColor: '#0284c7',
  },
  {
    id: 'b-03',
    name: 'Kestrel Dental Studio',
    category: 'Dental & Smile Care',
    slug: 'kestrel-dental',
    status: 'Active',
    googleConnected: true,
    lastUpdated: 'Yesterday',
    views: 198,
    reviewClicks: 96,
    qrScans: 57,
    privateCount: 2,
    primaryColor: '#059669',
  },
  {
    id: 'b-04',
    name: 'Veda Salon & Spa',
    category: 'Beauty & Grooming',
    slug: 'veda-salon',
    status: 'Draft',
    googleConnected: false,
    lastUpdated: '3 days ago',
    views: 18,
    reviewClicks: 0,
    qrScans: 0,
    privateCount: 0,
    primaryColor: '#db2777',
  },
]

export interface SampleFeedbackItem {
  id: string
  businessName: string
  customerName: string
  rating: number
  feedback: string
  source: 'qr' | 'web' | 'embed'
  timeAgo: string
  status: 'new' | 'reviewed' | 'resolved'
}

export const SAMPLE_FEEDBACK_ITEMS: SampleFeedbackItem[] = [
  {
    id: 'fb-1',
    businessName: 'Blue Harbour Coffee Co.',
    customerName: 'Rohan Kulkarni',
    rating: 2,
    feedback: 'Waited 20 minutes for an iced latte during the morning rush—staff seemed short-handed.',
    source: 'qr',
    timeAgo: '18 mins ago',
    status: 'new',
  },
  {
    id: 'fb-2',
    businessName: 'Apex Physio & Wellness',
    customerName: 'Ananya Sharma',
    rating: 3,
    feedback: 'Treatment was great, though parking instructions on the confirmation SMS would help.',
    source: 'web',
    timeAgo: '3 hours ago',
    status: 'reviewed',
  },
  {
    id: 'fb-3',
    businessName: 'Kestrel Dental Studio',
    customerName: 'Vikram Patel',
    rating: 3,
    feedback: 'Billing desk took a little extra time to email the insurance receipt.',
    source: 'embed',
    timeAgo: 'Yesterday',
    status: 'resolved',
  },
]

export interface PricingPlan {
  name: string
  tagline: string
  monthlyPrice: string
  annualPrice: string
  periodNote: string
  badge?: string
  isPopular?: boolean
  features: string[]
  ctaText: string
  ctaHref: string
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: 'Starter',
    tagline: 'Everything a single storefront or clinic needs to turn happy visits into Google reviews.',
    monthlyPrice: '₹0',
    annualPrice: '₹0',
    periodNote: 'Free forever for 1 verified location',
    features: [
      '1 Business profile & custom slug',
      'Smart 1–3★ private feedback shield',
      'Google Review direct redirect',
      'Printable PNG & SVG QR code',
      'Mobile-first public review page',
      'Email support',
    ],
    ctaText: 'Start Free',
    ctaHref: '/signup',
  },
  {
    name: 'Growth',
    tagline: 'Built for growing local brands using multi-language prompts, embeds, and NFC hardware.',
    monthlyPrice: '₹799',
    annualPrice: '₹649',
    periodNote: 'per month • up to 5 locations',
    badge: 'Most Popular',
    isPopular: true,
    features: [
      'Up to 5 Business profiles',
      'Custom logo, banner & brand accent color',
      '14-language saved prompts + CSV bulk import',
      'Embeddable website iframe widget',
      'Printable A6 counter stand card PDF/PNG',
      'Real-time QR, rating & click analytics',
    ],
    ctaText: 'Get Started with Growth',
    ctaHref: '/signup',
  },
  {
    name: 'Agency',
    tagline: 'Multi-tenant workspace for agencies, franchises, and multi-city hospitality groups.',
    monthlyPrice: '₹2,499',
    annualPrice: '₹1,999',
    periodNote: 'per month • unlimited locations',
    features: [
      'Unlimited business profiles',
      'Bulk business & review CSV importer',
      'Centralized private feedback resolution inbox',
      'Priority NFC standee bundle discounts',
      'Dedicated onboarding via WhatsApp',
      'Custom multi-location reporting',
    ],
    ctaText: 'Launch Agency Workspace',
    ctaHref: '/signup',
  },
]

export interface FaqItem {
  question: string
  answer: string
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What happens when a customer leaves 1 to 3 stars vs 4 or 5 stars?',
    answer:
      'ReviewNest uses smart rating routing. Customers who select 4 or 5 stars see helpful, editable review prompts and can copy their text and continue straight to your Google Business Review link in one tap. Customers who select 1 to 3 stars are gently routed to a private feedback form delivered straight to your ReviewNest dashboard inbox so you can resolve issues directly.',
  },
  {
    question: 'How do saved multi-language review prompts work?',
    answer:
      'Many happy customers want to leave a 5-star review but stare at a blank box. You can add or bulk-import tailored review templates in up to 14 languages (including English, Hindi, Gujarati, Marathi, Tamil, Spanish, French, and Arabic). ReviewNest rotates unseen prompts per browser session so customers get fresh, natural inspiration they can customize before posting.',
  },
  {
    question: 'Do customers need to install an app or create an account?',
    answer:
      'Never. Your public review page opens instantly in any mobile or desktop browser via link, QR scan, or NFC tap—zero sign-up or app download required.',
  },
  {
    question: 'Can I manage multiple branches or client businesses from one login?',
    answer:
      'Yes. ReviewNest is multi-tenant by design. Each business gets its own slug, logo, brand color, saved prompts, QR codes, embed snippet, and private feedback inbox—all managed cleanly from one dashboard.',
  },
  {
    question: 'How do the physical NFC standees and QR kits work?',
    answer:
      'Every ReviewNest NFC acrylic standee and counter card from our official Shop comes pre-linked to your public review page with ?source=qr tracking, so customers simply tap their phone or scan the QR code at your counter and ReviewNest tracks every scan separately from web links.',
  },
  {
    question: 'Can I embed the review experience on my own website?',
    answer:
      'Yes. Every business automatically gets a clean /embed/[slug] route and a ready-to-paste HTML iframe snippet inside the dashboard, compatible with WordPress, Shopify, Webflow, Next.js, and custom HTML sites.',
  },
]
