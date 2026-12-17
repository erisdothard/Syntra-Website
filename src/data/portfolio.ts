/* ── Centralized content data ── */

export interface Project {
  title: string
  tag: string
  stack: string
  featured: boolean
  description: string
  github?: string
  /** Production URL, for client work that is live. */
  live?: string
  /** One short line for the homepage proof strip. Presence opts a project in. */
  proof?: string
}

export interface ExperienceSection {
  label: string
  bullets: string[]
}

/** One block of background on the About tab. `claim` is the heading a buyer reads;
    `org` is the evidence behind it. No job titles, no dates: that packaging lives in resume.html. */
export interface Experience {
  claim: string
  org: string
  bullets?: string[]
  sections?: ExperienceSection[]
}

export interface Service {
  title: string
  desc: string
}

/** One thing a buyer can say yes to, with its price. Rendered on the home page. */
export interface Offer {
  name: string
  price: string
  /** Short qualifier shown beside the price. */
  note: string
  desc: string
}

/** A client's words about a build. `slug` ties it to the case-study page it appears on. */
export interface Testimonial {
  quote: string
  /** A sentence lifted word for word from `quote`, shown large. Never paraphrased. */
  highlight: string
  name: string
  role: string
  slug: string
}

export interface SkillGroup {
  category: string
  items: string[]
}

/* ── Projects ── */

export const projects: Project[] = [
  {
    title: 'Hyper Racer USA',
    tag: 'Website + CRM + Agentic Lead Pipeline',
    stack: 'Next.js 16 \u00b7 React 19 \u00b7 TypeScript \u00b7 Supabase \u00b7 Anthropic SDK \u00b7 GSAP \u00b7 Mapbox \u00b7 Resend \u00b7 Vercel',
    featured: true,
    description:
      'Full ecosystem rebuild for the US distributor of the X1 ground-effects race car \u2014 Wix to Next.js 16, live in production. Public site with a pricing configurator, inventory, a Mapbox dealer network, gallery, news and events; behind it a 19-section admin CRM where the client edits their own live site content, works a leads \u2192 customers \u2192 deals pipeline, and audits every mutation in an activity log. Inbound leads run an Anthropic-SDK agent pipeline \u2014 junk filter, enrichment, then scoring \u2014 dry-run by default and graded by an eval harness against the same code path production runs, with tokens, cost and latency itemised per call. Offline kiosk capture for trade shows.',
    live: 'https://www.hyperracerusa.com',
    proof: 'Site, configurator, CRM, and an AI lead pipeline.',
  },
  {
    title: 'DispatchRelay',
    tag: 'Freight Dispatch Platform',
    stack: 'React 19 · TypeScript · Vite · Turborepo · Stripe · Anthropic Claude · Vercel',
    featured: true,
    description:
      'Our own multi-role freight dispatch platform for carriers, brokers, shippers, and drivers, built across 20+ development phases and live at dispatchrelay.co. Autonomous load management, live GPS fleet tracking, billing automation, carrier verification, real-time bidding, and in-platform messaging, with a public demo of every role so a prospect can work a load end to end before signing anything.',
    live: 'https://www.dispatchrelay.co',
    proof: 'Our own freight dispatch platform, with a public demo of every role.',
  },
  {
    title: '3 Aces Trucking Inc.',
    tag: 'Commercial Carrier Site and Web Apps',
    stack: 'React 19 · Vite · Express · Supabase · Resend · Vercel',
    featured: true,
    description:
      'Application and web development for a commercial trucking carrier: the public site, plus office, driver and broker web apps. Loads are tracked with their documents attached (bill of lading, rate confirmation, proof of delivery), with analytics and Google Calendar sync.',
    live: 'https://www.3acestruckinginc.com',
    proof: 'Carrier site with office, driver and broker web apps, load tracking and document uploads.',
  },
  {
    title: 'BridgeLink Core',
    tag: 'Healthcare Data Interoperability',
    stack: 'Mirth Connect · PostgreSQL · HL7 v2.5 · FHIR R4',
    featured: true,
    proof: 'HL7 v2.5 / FHIR R4 integration engine across four channels.',
    description:
      'Production-style HL7 and FHIR R4 data integration engine. Orchestrates four automated pipeline channels covering high-volume ORU lab routing, clinical ADT transaction processing, and secure healthcare API infrastructure.',
    github: 'https://github.com/erisdothard/healthcare-integration-portfolio',
  },
  {
    title: 'PropLogix Extraction Pipeline',
    tag: 'AI-Powered Property Data Extraction',
    stack: 'Python · FastAPI · Claude API · Playwright · Pydantic · MCP · Streamlit',
    featured: true,
    description:
      'Agentic property data extraction system that scrapes county appraiser sites via Playwright, extracts structured records through Claude tool use with per-field confidence scoring, and routes results through auto-approve, human-review, or reject lanes. Three service surfaces — FastAPI gateway, MCP server for AI agents, and Streamlit monitoring dashboard.',
    github: 'https://github.com/erisdothard/property-data-extraction-pipeline',
  },
  {
    title: 'Launch Control',
    tag: 'Site, CRM and Agent Crew',
    stack: 'Next.js 16 · Tailwind v4 · Supabase · Python worker on Railway · Claude · Microsoft Graph · Vercel',
    featured: true,
    description:
      'The site, the CRM and the agents for a business development firm. A CRM with leads, deals, customers, a synced Outlook and Gmail inbox, drafts, campaigns, calendar and tasks; a lead finder that scores prospects with Claude; and agents that draft outreach for a person to approve, with send caps and a halt switch.',
    live: 'https://www.golaunchcontrol.com',
  },
  {
    title: 'Safety Net Career Consulting',
    tag: 'Site, Booking and Client Portal',
    stack: 'Next.js 16 · React 19 · Tailwind v4 · Supabase · FastAPI · LiveKit · Vercel',
    featured: true,
    description:
      'The public site and the portal for a career consulting practice. Clients book online, meet their consultant in a video session room, and keep a career profile in their own portal; consultants get a view of each client. Each client sees only their own records, enforced in the database and covered by an isolation test suite.',
    live: 'https://www.safetynetconsulting.org',
  },
  {
    title: 'CVZ-TV',
    tag: 'Interactive Portfolio',
    stack: 'Vite · TypeScript · Vercel',
    featured: true,
    description:
      'A portfolio for Nashville visual designer Cole Anderson, built as a 1990s TV and VCR. Press power and the set warms up; four VHS tapes are the navigation; each tape plays its own body of work, with a volume and static sound system. 47 pieces moved over from his Wix site.',
    live: 'https://cole-a.vercel.app',
  },
  {
    title: 'Tony Skate Club',
    tag: 'Personal Brand Site',
    stack: 'Next.js 16 · Tailwind v4 · Vercel',
    featured: false,
    description:
      'A site for Nashville skater and model Tony Woodland and the group skates he runs: his story, the club, a video reel, his brand work and a way to book him.',
    live: 'https://tony-woodland-skates.vercel.app',
  },
  {
    title: 'UBM Group',
    tag: 'Consultancy Marketing Site',
    stack: 'Vite · React 19 · TypeScript · Tailwind v4 · Vercel',
    featured: false,
    description:
      'The marketing site for a healthcare integration consultancy: services, process, about and case-study sections, with the identity work behind it.',
    live: 'https://www.ubmgroupllc.com',
  },
  {
    title: 'Eazl',
    tag: 'Art Marketplace App',
    stack: 'Expo · React Native · Supabase · Vercel',
    featured: true,
    description:
      'A juried marketplace for local art, built as a mobile app with a web version. Buyers pick a city and swipe through work from artists there, then open the piece and the artist behind it.',
    live: 'https://eazl-app.vercel.app',
  },
  {
    title: 'Ken Sable',
    tag: 'Artist Site',
    stack: 'Vite · TypeScript · Vercel',
    featured: false,
    description:
      'A site for Nashville producer and DJ Ken Sable, built as a home-video disc menu: Play, Scene Selection, Special Features and Credits, with a radio player and a press kit.',
    live: 'https://ken-sable-seven.vercel.app',
  },
  {
    title: 'Sam Shoyer',
    tag: 'Artist Site',
    stack: 'HTML · CSS · JavaScript · Web Audio · Vercel',
    featured: false,
    description:
      'A site for Colorado multi-instrumentalist and live-loop performer Sam Shoyer, with a six-layer loop station you play in the browser, his shows, his four sets and a lessons page.',
    live: 'https://sam-shoyer.vercel.app',
  },
]

/* ── Experience ── */

export const experience: Experience[] = [
  {
    claim: 'Full builds, live in production',
    org: 'Syntra AI',
    sections: [
      {
        label: 'Capabilities & Execution',
        bullets: [
          'Deliver full builds end to end — frontend, backend, database, and the AI agents that run inside them — scoped directly with the client and owned through production deployment and support',
          'Custom integration and agentic workflow engineering: REST and MCP APIs, third-party pipelines, and legacy systems connected to model-driven automation, under the change-management discipline carried forward from regulated banking work',
        ],
      },
      {
        label: 'Shipped Infrastructure',
        bullets: [
          'Hyper Racer USA — full ecosystem rebuild for the US distributor of the X1 ground-effects race car, Wix to Next.js 16 and live in production: public site, pricing configurator, Mapbox dealer network, and a 19-section admin CRM the client edits their own live pages from; inbound leads run an Anthropic-SDK agent pipeline (enrich, score, prioritise) graded by an eval harness with per-request cost logging',
          'DispatchRelay — our own multi-role freight dispatch platform (dispatchrelay.co), built across 20+ phases with autonomous load management, live GPS tracking, billing automation, carrier verification, and a public demo of every role',
          'BridgeLink Core — HL7 v2.5 / FHIR R4 integration engine across four channels: ORU lab routing with NPI provider enrichment and critical-result branching, ADT admit/discharge/update with UPSERT for duplicate-admit resilience, and FHIR R4 Patient/Observation Bundles with LOINC-coded results',
          '3 Aces Trucking Inc. — application and web development for a commercial trucking carrier: the public site plus office, driver and broker web apps, with load tracking and document uploads',
        ],
      },
    ],
  },
  {
    claim: 'AI agents wired into enterprise finance workflows',
    org: 'Caterpillar Financial',
    sections: [
      {
        label: 'AI Engineering & Agent Integration',
        bullets: [
          'Build and deploy AI agents into core business workflows \u2014 wiring model-driven decisioning into the systems the business already runs on',
          'Replace manual, human-in-the-loop steps with automated pipelines: identify the routing, lookup, and reconciliation work analysts do by hand, then move it to scheduled or event-driven execution',
          'Own solutions end to end \u2014 problem framing with business stakeholders, data sourcing, agent and model design, deployment, and the monitoring that keeps output trustworthy in production',
        ],
      },
      {
        label: 'Data Platform \u2014 Snowflake-first',
        bullets: [
          'Snowflake as the primary platform: data modeling, SQL development, and the warehouse layer that downstream reporting and automation depend on',
          'Dataiku flows for automated ingestion, transformation, and validation \u2014 repeatable pipelines in place of one-off extracts',
          'Build and maintain the curated datasets analytics and AI workloads read from, with validation rules that catch bad data before it reaches a dashboard or a model',
        ],
      },
      {
        label: 'Reporting & Decision Support',
        bullets: [
          'Power BI reporting built directly on the warehouse layer, so figures refresh themselves instead of being rebuilt by hand each cycle',
          'Translate stakeholder questions into data products \u2014 specify the metric, source the data, and deliver the view the decision actually needs',
        ],
      },
    ],
  },
  {
    claim: 'Card-issuance integrations for 50+ banks, CJIS-certified',
    org: 'CPI Card Group',
    sections: [
      {
        label: 'Core Development: SQL, XML & Python',
        bullets: [
          'CJIS-certified — government security clearance for financial systems',
          'Wrote and maintained SQL, XML, HTML, and Python in a regulated production environment with formal change control',
          'Ran SQL across 50+ bank client databases — investigation, validation, profiling, and large-volume data extracts with QA gates before every push',
          'Built reusable Python and SQL automation adopted into CPI\'s central library and used across the integration team',
          'Managed 30+ concurrent bank implementation tickets; presented changes in dev review meetings and coordinated production pushes with DevOps',
        ],
      },
      {
        label: 'File Format Design & Source-to-Target Mapping',
        bullets: [
          'Designed XML and flat-file formats for 50+ bank clients — field-level gap analysis, custom mapping logic, and source-to-target mapping from requirements through production deployment',
          'Built parse-and-transform pipelines and configured SFTP integrations per client, working directly with client IT to resolve technical decisions',
        ],
      },
      {
        label: 'Client Onboarding & Production Recovery',
        bullets: [
          'Onboarded enterprise financial institution clients end-to-end across 50+ bank implementations — from programming-implementation setup through live production',
          'Owned SLA-driven production recovery — diagnostic SQL to isolate failures, grouped by error type, reprocessed up to 10,000+ files per incident',
          'Provided product-tech support across the full card-issuance pipeline including remote troubleshooting at application, OS, and network layers',
        ],
      },
    ],
  },
]

/* ── Services ── */

export const services: Service[] = [
  {
    title: 'Websites',
    desc: 'The site your customers see, built around how you sell: booking, ordering, storefronts, pricing tools and client logins. On your domain, in your hosting account, with the back end behind it. New builds, rebuilds of sites that have outgrown their platform, or additions to what you run.',
  },
  {
    title: 'The software your team runs on',
    desc: 'The back office behind the site, or the app your team works in all day: customers, orders, jobs, inventory, scheduling and records in one place, with a log of every change. Shaped to how you work and connected to the accounting, payment and email tools you already use.',
  },
  {
    title: 'AI on the routine work',
    desc: 'AI agents that work inside your own system: sorting inquiries, researching leads, reading documents, drafting replies, answering routine questions. Every action is logged with its cost, a person approves wherever it matters, and it all runs on accounts you hold.',
  },
]

/* ── Testimonials ── */

export const testimonials: Testimonial[] = [
  {
    quote:
      "I'm not a tech guy. Eris built us a CRM app that runs the whole operation. Leads, customers, deals, inventory, pricing, it's all in one place and I can change any of it myself. He moves quick too. I'd ask for something and it'd be built and live before I got to the next thing on my list. Leads come in already researched, so I know who I'm calling. Things run a lot smoother now.",
    name: 'Lou Werner',
    role: 'Principal, Hyper Racer USA',
    slug: 'hyper-racer',
    highlight: "it's all in one place and I can change any of it myself.",
  },
  {
    quote: "My old site was on Wix. Now it's a TV. You hit power, it warms up, you pick a tape. Feels like me.",
    name: 'Cole Anderson',
    role: 'Visual designer, CVZ-TV',
    slug: 'cvz-tv',
    highlight: "Now it's a TV.",
  },
  {
    quote:
      'We needed more than a website. Eris gave us booking and a portal where we actually sit down with clients on video, and every client gets their own login. He listens, which helps.',
    name: 'Lee Johnson Jr',
    role: 'Co-founder, Safety Net Career Consulting',
    slug: 'safety-net',
    highlight: "every client gets their own login.",
  },
  {
    quote: "Everything's in one spot now. The club, my edits, the brand stuff, how to book me. Eris got what I was going for.",
    name: 'Tony Woodland',
    role: 'Tony Skate Club',
    slug: 'tony-skate-club',
    highlight: "Eris got what I was going for.",
  },
]

/* ── How a build is bought (single source of truth: the price is quoted per job, never listed) ── */

export const buyerLine = 'For businesses that have outgrown off-the-shelf tools.'

export const offers: Offer[] = [
  {
    name: 'First conversation',
    price: 'Free',
    note: 'No charge to scope the job',
    desc: 'Tell us what you need: a website, the software behind it, or both. We map what it has to do, who uses it and what it connects to, then send a written plan and a price for that job.',
  },
  {
    name: 'The build',
    price: 'Priced per job',
    note: 'Plan and price before work starts',
    desc: 'A website, a full back end or anything between, built to the written plan. It goes live on your domain and in your accounts. The code, the database and the accounts are yours.',
  },
  {
    name: 'Care plan',
    price: 'Optional',
    note: 'Monthly, after handover',
    desc: 'Changes, new features, monitoring and agent tuning from the people who built it. Whether you take it or not, the system stays yours.',
  },
]

/* ── Background orgs (Portfolio and About tabs: names only, no titles or dates) ── */

export const backgroundOrgs = ['Google Fiber', 'CPI Card Group', 'Caterpillar Financial']

/* ── Certifications ── */

export interface Certification {
  name: string
  issuer: string
  date: string
}

export const certifications: Certification[] = [
  { name: 'Claude Code in Action', issuer: 'Anthropic', date: '' },
  { name: 'Model Context Protocol: Advanced Topics', issuer: 'Anthropic', date: '' },
  { name: 'Introduction to Model Context Protocol', issuer: 'Anthropic', date: '' },
  { name: 'Claude 101', issuer: 'Anthropic', date: '' },
  { name: 'Building with the Claude API', issuer: 'Anthropic', date: '' },
]

/* ── Skills (for resume view) ── */

export const skills: SkillGroup[] = [
  { category: 'Frontend', items: ['React', 'Next.js', 'TypeScript', 'Ionic', 'Three.js', 'GSAP'] },
  { category: 'Backend', items: ['Python', 'Java', 'Node.js', 'FastAPI', 'Express', 'PostgreSQL', 'SQL Server'] },
  { category: 'AI & Automation', items: ['Anthropic API', 'LangChain', 'LangGraph', 'MCP', 'Voice AI', 'Test Automation'] },
  { category: 'Integration & APIs', items: ['REST APIs', 'CRM Automation', 'SFTP', 'HL7', 'FHIR', 'Mirth Connect', 'OAuth 2.0'] },
  { category: 'Data', items: ['SQL', 'Snowflake', 'Dataiku', 'Power BI', 'Data Modeling', 'Data Validation', 'Data Engineering', 'ETL / ELT Pipelines'] },
  { category: 'Infrastructure', items: ['Docker', 'Kubernetes', 'AWS', 'GCP', 'Supabase', 'GitHub Actions', 'Networking'] },
]
