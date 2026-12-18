/**
 * Guides: one buyer question per page, answered from builds that are live.
 * Every fact here restates something a linked case study shows.
 */

export interface GuideSection {
  q: string
  paras: string[]
  points?: string[]
}

export interface Guide {
  slug: string
  eyebrow: string
  headline: string
  /** The short answer. Also the page description. */
  answer: string
  sections: GuideSection[]
  /** Case-study slugs the guide draws on, each with what that build shows. */
  builds: { slug: string; text: string }[]
  /** Slug of the service page this guide belongs to. */
  service: string
  published: string
}

const COST: GuideSection = {
  q: 'What does it cost?',
  paras: [
    'It is priced per job. The first conversation is free. You then get a written plan and a price for your job, and you see both before any work starts.',
  ],
}

export const guidesPage = {
  eyebrow: 'Guides',
  headline: 'Straight answers, taken from builds that are live.',
  lead: 'Each guide takes one question buyers ask before a build and answers it with what Syntra AI shipped.',
}

export const guides: Guide[] = [
  {
    slug: 'wix-to-custom-website',
    eyebrow: 'Guide · Websites',
    headline: 'Moving a business off Wix: what a custom rebuild changes.',
    answer:
      'A site builder is the right tool while the site is a brochure. A rebuild earns its place once the site has to price, sell, book or feed the rest of the business. This is what changed in two Wix rebuilds Syntra AI shipped.',
    sections: [
      {
        q: 'When has a business outgrown a site builder?',
        paras: [
          'When the real work has moved off the site. Quotes get worked out over email, stock lives in a spreadsheet, and leads are copied by hand into another tool. Each of those is a job the site can do itself once it is built for it.',
        ],
        points: [
          'The price depends on options the customer picks.',
          'What is in stock changes, and the site has to show it.',
          'Dealers or locations need a map that stays current.',
          'Every lead has to land in a pipeline somebody works.',
          'Staff need to change the site themselves, beyond what a template allows.',
        ],
      },
      {
        q: 'What does the rebuilt site do that the old one could not?',
        paras: [
          'Hyper Racer USA is the US distributor of the X1 ground-effects race car, and its site ran on Wix. Syntra AI rebuilt it on Next.js. The public site now has a pricing configurator, live inventory, a Mapbox map of the dealer network, a gallery, news and events.',
          'At trade shows the same site runs in a kiosk mode that takes leads with no connection and syncs them when it is back online.',
        ],
      },
      {
        q: 'What happens to the content on the old site?',
        paras: [
          'It moves. Cole Anderson, a Nashville visual designer, had his portfolio on Wix. All 47 pieces moved into the new site, which visitors operate like a 1990s television: power it on, load a tape, and that body of work plays.',
        ],
      },
      {
        q: 'Who edits the site after the rebuild?',
        paras: [
          'The client does. Hyper Racer USA works from a 19-section admin panel. The team edits the live site content there and works a pipeline of leads, customers and deals in the same place. Every change is written to an activity log.',
        ],
      },
      {
        q: 'Who owns the site?',
        paras: ['The client. Hyper Racer USA holds the code, the database and the accounts. Cole Anderson holds his site.'],
      },
      COST,
    ],
    builds: [
      { slug: 'hyper-racer', text: 'Rebuilt from Wix into a site, a CRM and an agent pipeline on every lead.' },
      { slug: 'cvz-tv', text: 'A portfolio moved off Wix and into a television set you switch on.' },
    ],
    service: 'websites',
    published: '2026-12-18',
  },
  {
    slug: 'custom-crm-vs-off-the-shelf',
    eyebrow: 'Guide · Business software',
    headline: 'Custom CRM or off-the-shelf: how to decide.',
    answer:
      'Buy a CRM when contacts, deals and reminders cover the job. Build one when the CRM also has to run the website, the mailbox or the agents. Two CRMs Syntra AI built show where that line sits.',
    sections: [
      {
        q: 'When is an off-the-shelf CRM the right call?',
        paras: [
          'When the team sells the way the product expects. If a list of contacts, a deal pipeline and reminders cover the work, a packaged CRM does it well and there is nothing to build.',
        ],
      },
      {
        q: 'When is a custom CRM the better buy?',
        paras: ['When the CRM has to be joined to things a packaged product keeps apart. These are the signs:'],
        points: [
          'The same record gets typed into two systems.',
          'Staff export spreadsheets to carry data from one tool to the next.',
          'The website and the CRM hold different versions of the same price or product.',
          'Email with a customer lives in a mailbox, away from that customer\'s record.',
          'You want agents working the pipeline, with a record of what each one did.',
        ],
      },
      {
        q: 'What does a custom CRM look like in practice?',
        paras: [
          'Hyper Racer USA runs on a 19-section admin panel. The team edits the live website from it, works leads, customers and deals in one pipeline, and every change is written to an activity log. Each inbound lead is enriched and scored by an agent pipeline, so the team sees who to call first.',
          'Launch Control, a business development firm, has leads, deals, customers, drafts, campaigns, calendar and tasks in one place. Its Outlook and Gmail mailboxes sync into the CRM, so every conversation sits beside its lead. A lead finder reads prospects\' sites and scores each one against a fixed set of factors.',
        ],
      },
      {
        q: 'Can it connect to the tools already in use?',
        paras: [
          'Yes. The builds above connect to Outlook, Gmail, Stripe and Mapbox. The system Syntra AI built for 3 Aces Trucking syncs its loads to Google Calendar.',
        ],
      },
      {
        q: 'Who owns the CRM and the data in it?',
        paras: ['The client. Hyper Racer USA holds the code, the database and the accounts. Launch Control runs its CRM on its own accounts.'],
      },
      COST,
    ],
    builds: [
      { slug: 'hyper-racer', text: 'A 19-section CRM that also edits the live site and scores every lead.' },
      { slug: 'launch-control', text: 'A CRM with a synced inbox, a lead finder and agents that draft outreach.' },
      { slug: '3-aces-trucking', text: 'Office, driver and broker web apps on one set of loads.' },
    ],
    service: 'business-software',
    published: '2026-12-18',
  },
  {
    slug: 'supervising-ai-agents',
    eyebrow: 'Guide · AI automation',
    headline: 'How to keep AI agents supervised in a business.',
    answer:
      'An agent belongs in a business when a person can see what it did, see what it cost, and stop it. These are the controls running in two agent systems Syntra AI built.',
    sections: [
      {
        q: 'What should an AI agent be allowed to do on its own?',
        paras: [
          'Research, read, score and draft. Anything that reaches a customer waits for a person. At Launch Control every campaign an agent writes is a draft. A person schedules it or it does not go.',
        ],
      },
      {
        q: 'How do you test an agent before it touches real work?',
        paras: [
          'The Hyper Racer USA agents run dry by default: a new behaviour is observed before it is allowed to act. An eval harness grades them against a fixed set of cases, on the same code path production runs, so a change that makes an agent worse shows up in the grades.',
        ],
      },
      {
        q: 'How do you know what an agent did and what it cost?',
        paras: [
          'By itemising it. On the Hyper Racer USA pipeline, tokens and cost are recorded for every call, so the client can read what the agents did and what it cost. Launch Control has an operations board that shows what each agent did.',
        ],
      },
      {
        q: 'What stops an agent from sending something wrong?',
        paras: ['Rules the agent cannot talk its way past. Launch Control runs three:'],
        points: [
          'Each email has to open on one fact observed on the prospect\'s own site. A draft that cannot is rewritten once, then dropped.',
          'Sends are capped per campaign and per mailbox.',
          'A halt switch stops everything and fails closed.',
        ],
      },
      {
        q: 'Where do agents fit first?',
        paras: [
          'On routine work with a clear check. At Hyper Racer USA each inbound lead is enriched and scored, so the team sees who to call first. At Launch Control agents find prospects, read their sites, score each one and draft the outreach for a person to approve.',
        ],
      },
      COST,
    ],
    builds: [
      { slug: 'hyper-racer', text: 'An agent pipeline on every lead, with dry runs, an eval harness and itemised cost.' },
      { slug: 'launch-control', text: 'Agents that research and draft, with send caps, a halt switch and an operations board.' },
    ],
    service: 'ai-automation',
    published: '2026-12-18',
  },
]

export function findGuide(slug: string | undefined): Guide | undefined {
  return guides.find((g) => g.slug === slug)
}
