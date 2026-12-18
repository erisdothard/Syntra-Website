/**
 * Every page that has its own address, apart from the home page. This file is
 * metadata only, so the home page can consult it without loading a page component,
 * and scripts/prerender.mjs can write one HTML file per entry at build.
 */

export const SITE_ORIGIN = 'https://www.syntraai.tech'

export type PageKey = 'start' | 'blueprint' | 'services' | 'work' | 'case' | 'government' | 'service' | 'about' | 'guides' | 'guide'

export interface PageMeta {
  path: string
  key: PageKey
  /** Case-study slug for key === 'case'; service slug for key === 'service'; guide slug for key === 'guide'. */
  slug?: string
  title: string
  description: string
}

export const pages: PageMeta[] = [
  {
    path: '/start',
    key: 'start',
    title: 'Your website and the software your business runs on | Syntra AI',
    description:
      'For businesses that have outgrown off-the-shelf tools. Syntra AI builds your website and the software your business runs on, with AI on the routine work. The first conversation is free.',
  },
  {
    path: '/government',
    key: 'government',
    title: 'Software for public agencies: websites, portals and internal systems | Syntra AI',
    description:
      'Syntra AI builds websites, portals, internal tools and supervised AI assistance for public offices in Tennessee and beyond. Written quotes for each scope, and full ownership by the agency.',
  },
  {
    path: '/blueprint',
    key: 'blueprint',
    title: 'How a build works: a free first conversation, then a plan and a price | Syntra AI',
    description:
      'How a Syntra AI build works: a free first conversation, a written plan and a price for your job before any work starts, then the build, handed over and owned by you.',
  },
  {
    path: '/services',
    key: 'services',
    title: 'Websites, business software and AI on the routine work | Syntra AI',
    description:
      'What Syntra AI builds: the website your customers see, the software your team runs on, and AI agents that take the routine work. Priced per job, fully owned by you.',
  },
  {
    path: '/about',
    key: 'about',
    title: 'About Syntra AI: a Nashville software consultancy | Syntra AI',
    description:
      'Syntra AI is a software consultancy in Nashville, Tennessee: custom websites, business software and AI agents, with a track record in enterprise finance and bank card-issuance systems.',
  },
  {
    path: '/services/websites',
    key: 'service',
    slug: 'websites',
    title: 'Custom website design and development in Nashville | Syntra AI',
    description:
      'Custom websites from Syntra AI in Nashville: pricing configurators, booking, client portals, payments and an admin panel you edit the live site from. On your domain, in your accounts, owned by you.',
  },
  {
    path: '/services/business-software',
    key: 'service',
    slug: 'business-software',
    title: 'Custom business software, CRM and web application development | Syntra AI',
    description:
      'Custom CRMs, internal tools and multi-role web applications from Syntra AI: customers, orders, inventory, documents and billing in one system, connected to the tools you already use and owned by you.',
  },
  {
    path: '/services/ai-automation',
    key: 'service',
    slug: 'ai-automation',
    title: 'AI automation and AI agents for business workflows | Syntra AI',
    description:
      'AI agents from Syntra AI that research leads, read documents and draft replies inside your own system. Every action is logged with its cost, and a person approves wherever it matters.',
  },
  {
    path: '/work',
    key: 'work',
    title: 'Shipped work: eleven systems, apps and sites | Syntra AI',
    description:
      'Systems Syntra AI has built and put into production: a distributor site with configurator, CRM and lead agents; a carrier site with a customer portal; a multi-role freight dispatch platform.',
  },
  {
    path: '/work/hyper-racer',
    key: 'case',
    slug: 'hyper-racer',
    title: 'Hyper Racer USA: Wix to a site, a 19-section CRM and lead agents | Syntra AI',
    description:
      'How Syntra AI rebuilt Hyper Racer USA from Wix to Next.js: pricing configurator, inventory, dealer map, a CRM the client edits the live site from, and an agent pipeline that researches and scores every lead.',
  },
  {
    path: '/work/3-aces-trucking',
    key: 'case',
    slug: '3-aces-trucking',
    title: '3 Aces Trucking: carrier site with office, driver and broker web apps | Syntra AI',
    description:
      'Application and web development for a commercial trucking carrier: the public site plus office, driver and broker web apps, with load tracking and document uploads.',
  },
  {
    path: '/work/dispatchrelay',
    key: 'case',
    slug: 'dispatchrelay',
    title: 'DispatchRelay: a freight dispatch platform for four roles | Syntra AI',
    description:
      'DispatchRelay is Syntra AI\'s own freight dispatch platform for carriers, brokers, shippers and drivers, with load management, live GPS tracking, billing and a public demo of every role.',
  },
  {
    path: '/work/launch-control',
    key: 'case',
    slug: 'launch-control',
    title: 'Launch Control: a site, a CRM and an agent crew | Syntra AI',
    description:
      'How Syntra AI built the site, the CRM with a synced inbox, the lead finder and the supervised outreach agents for Launch Control, a business development firm.',
  },
  {
    path: '/work/safety-net',
    key: 'case',
    slug: 'safety-net',
    title: 'Safety Net Career Consulting: site, booking and client portal | Syntra AI',
    description:
      'The public site and client portal Syntra AI built for a career consulting practice: online booking, video session rooms, a career profile and a consultant view of every client.',
  },
  {
    path: '/work/cvz-tv',
    key: 'case',
    slug: 'cvz-tv',
    title: 'CVZ-TV: a portfolio you operate like a 1990s TV and VCR | Syntra AI',
    description:
      'The interactive portfolio Syntra AI built for Nashville visual designer Cole Anderson: a television set you switch on, with VHS tapes as the navigation.',
  },
  {
    path: '/work/tony-skate-club',
    key: 'case',
    slug: 'tony-skate-club',
    title: 'Tony Skate Club: a site for a Nashville skater and his club | Syntra AI',
    description:
      'The personal site Syntra AI built for Nashville skater and model Tony Woodland: his story, his skate club, a video reel and his brand work.',
  },
  {
    path: '/work/ubm-group',
    key: 'case',
    slug: 'ubm-group',
    title: 'UBM Group: marketing site for a healthcare integration consultancy | Syntra AI',
    description:
      'The marketing site and identity work Syntra AI built for UBM Group, a healthcare integration consultancy.',
  },
  {
    path: '/work/eazl',
    key: 'case',
    slug: 'eazl',
    title: 'Eazl: a juried local-art marketplace app | Syntra AI',
    description:
      'The mobile app and web version Syntra AI built for Eazl, a juried marketplace for local art that buyers swipe through city by city.',
  },
  {
    path: '/work/ken-sable',
    key: 'case',
    slug: 'ken-sable',
    title: 'Ken Sable: an artist site built as a home-video disc menu | Syntra AI',
    description:
      'The site Syntra AI built for Nashville producer and DJ Ken Sable: a disc menu for navigation, a radio player and a press kit.',
  },
  {
    path: '/work/sam-shoyer',
    key: 'case',
    slug: 'sam-shoyer',
    title: 'Sam Shoyer: a musician\'s site with a playable loop station | Syntra AI',
    description:
      'The site Syntra AI built for Colorado live-loop performer and music teacher Sam Shoyer: a six-layer loop station in the browser, shows, four bookable sets and lessons.',
  },
  {
    path: '/guides',
    key: 'guides',
    title: 'Guides: websites, CRMs and AI agents, answered from live builds | Syntra AI',
    description:
      'Guides from Syntra AI in Nashville: moving off Wix, custom CRM or off-the-shelf, and keeping AI agents supervised. Each one is answered from builds that are live.',
  },
  {
    path: '/guides/wix-to-custom-website',
    key: 'guide',
    slug: 'wix-to-custom-website',
    title: 'Moving a business off Wix: what a custom rebuild changes | Syntra AI',
    description:
      'When a business has outgrown Wix, what a custom rebuild adds, what happens to the old content and who owns the result, from two rebuilds Syntra AI shipped.',
  },
  {
    path: '/guides/custom-crm-vs-off-the-shelf',
    key: 'guide',
    slug: 'custom-crm-vs-off-the-shelf',
    title: 'Custom CRM or off-the-shelf: how to decide | Syntra AI',
    description:
      'When to buy a CRM and when to build one, with two custom CRMs Syntra AI built: one that edits the live website, one with a synced inbox and agents.',
  },
  {
    path: '/guides/supervising-ai-agents',
    key: 'guide',
    slug: 'supervising-ai-agents',
    title: 'How to keep AI agents supervised in a business | Syntra AI',
    description:
      'The controls that keep AI agents in check: dry runs, an eval harness, itemised cost, human approval, send caps and a halt switch, from two systems Syntra AI built.',
  },
]

/** Matches with or without a trailing slash. Returns undefined for the home page and unknown paths. */
export function findPage(pathname: string): PageMeta | undefined {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return pages.find((p) => p.path === clean)
}
