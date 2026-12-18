import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { offers } from '../data/portfolio'
import { shotSrc } from '../lib/shots'
import { faqs, findCaseStudy, findServiceDetail } from './content'
import { findGuide } from './guides'
import { SITE_ORIGIN, pages } from './pages'
import type { PageMeta } from './pages'
import { SiteApp } from './SiteApp'
import App from '../App'

/** Build-time only: loaded by scripts/prerender.mjs through Vite, never by the browser. */

export interface RenderedPage {
  path: string
  title: string
  description: string
  url: string
  html: string
  jsonLd: object[]
  /** Absolute URL of the link-preview image, when the page has its own. */
  ogImage?: string
}

const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: 'Syntra AI',
  url: `${SITE_ORIGIN}/`,
  email: 'erisdothard@syntraai.tech',
  description:
    'Syntra AI builds websites and the software businesses run on, with AI on the routine work, as one system the client owns.',
  disambiguatingDescription:
    'Software consultancy in Nashville, Tennessee, at syntraai.tech: custom websites, business software and AI agents.',
  logo: `${SITE_ORIGIN}/img/logo-wordmark-v2.png`,
  image: `${SITE_ORIGIN}/img/og-v1.jpg`,
  hasMap: 'https://maps.google.com/?cid=7818603982056271830',
  sameAs: ['https://maps.google.com/?cid=7818603982056271830'],
  address: { '@type': 'PostalAddress', addressLocality: 'Nashville', addressRegion: 'TN', addressCountry: 'US' },
  areaServed: [
    { '@type': 'City', name: 'Nashville' },
    { '@type': 'State', name: 'Tennessee' },
    { '@type': 'Country', name: 'United States' },
  ],
  knowsAbout: [
    'Custom website development',
    'Custom business software',
    'CRM development',
    'Web application development',
    'AI agents',
    'AI automation',
    'Systems integration',
  ],
}

export { ORGANIZATION }

/** "$1,500" -> "1500". Only used for offers whose price is a single figure. */
function plainAmount(price: string): string | null {
  const match = /^\$([\d,]+)$/.exec(price.trim())
  return match ? match[1].replace(/,/g, '') : null
}

/** Where a page sits: Home, then its section, then the page itself. */
function breadcrumbFor(page: PageMeta): object {
  const trail: { name: string; path: string }[] = [{ name: 'Home', path: '/' }]
  if (page.key === 'service') trail.push({ name: 'Services', path: '/services' })
  if (page.key === 'case') trail.push({ name: 'Shipped work', path: '/work' })
  if (page.key === 'guide') trail.push({ name: 'Guides', path: '/guides' })
  const SHORT: Partial<Record<PageMeta['key'], string>> = { services: 'Services', work: 'Shipped work', start: 'Start', blueprint: 'How a build works', government: 'Public agencies', about: 'About', guides: 'Guides' }
  const service = page.key === 'service' ? findServiceDetail(page.slug) : undefined
  trail.push({ name: service ? service.eyebrow.split(' · ')[0] : (SHORT[page.key] ?? page.title.split(' | ')[0].split(':')[0]), path: page.path })
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: `${SITE_ORIGIN}${step.path}`,
    })),
  }
}

function jsonLdFor(page: PageMeta): object[] {
  return [...entitiesFor(page), breadcrumbFor(page)]
}

function entitiesFor(page: PageMeta): object[] {
  const webPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: `${SITE_ORIGIN}${page.path}`,
    isPartOf: { '@id': `${SITE_ORIGIN}/#organization` },
  }
  if (page.key === 'service') {
    const detail = findServiceDetail(page.slug)
    if (!detail) return [ORGANIZATION, webPage]
    return [
      ORGANIZATION,
      webPage,
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: detail.eyebrow.split(' · ')[0],
        description: page.description,
        url: `${SITE_ORIGIN}${page.path}`,
        provider: { '@id': `${SITE_ORIGIN}/#organization` },
        areaServed: 'US',
      },
    ]
  }
  if (page.key === 'guide') {
    const guide = findGuide(page.slug)
    if (!guide) return [ORGANIZATION, webPage]
    return [
      ORGANIZATION,
      webPage,
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.headline,
        description: page.description,
        abstract: guide.answer,
        url: `${SITE_ORIGIN}${page.path}`,
        mainEntityOfPage: `${SITE_ORIGIN}${page.path}`,
        image: `${SITE_ORIGIN}/img/og-v1.jpg`,
        datePublished: guide.published,
        dateModified: guide.published,
        author: { '@id': `${SITE_ORIGIN}/#organization` },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: guide.sections.map((s) => ({
          '@type': 'Question',
          name: s.q,
          acceptedAnswer: { '@type': 'Answer', text: [...s.paras, ...(s.points ?? [])].join(' ') },
        })),
      },
    ]
  }
  if (page.key === 'about') return [ORGANIZATION, { ...webPage, '@type': 'AboutPage', about: { '@id': `${SITE_ORIGIN}/#organization` } }]
  if (page.key === 'services') {
    const faqPage = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }
    return [ORGANIZATION, webPage, faqPage]
  }
  if (page.key === 'case') {
    const study = findCaseStudy(page.slug)
    if (!study) return [ORGANIZATION, webPage]
    return [
      ORGANIZATION,
      webPage,
      {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: study.project,
        headline: study.headline,
        description: page.description,
        url: `${SITE_ORIGIN}${page.path}`,
        image: `${SITE_ORIGIN}${shotSrc(study.slug)}`,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
      },
    ]
  }
  if (page.key !== 'blueprint') return [ORGANIZATION, webPage]
  const amount = plainAmount(offers[0].price)
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: offers[0].name,
    description: offers[0].desc,
    provider: { '@id': `${SITE_ORIGIN}/#organization` },
    ...(amount ? { offers: { '@type': 'Offer', price: amount, priceCurrency: 'USD' } } : {}),
  }
  return [ORGANIZATION, webPage, service]
}

export function renderAll(): RenderedPage[] {
  return pages.map((page) => ({
    path: page.path,
    title: page.title,
    description: page.description,
    url: `${SITE_ORIGIN}${page.path}`,
    html: renderToString(createElement(SiteApp, { page })),
    jsonLd: jsonLdFor(page),
    ...(page.key === 'case' && page.slug ? { ogImage: `${SITE_ORIGIN}${shotSrc(page.slug)}` } : {}),
  }))
}

/** The home page's markup, so its headline and copy are in the HTML response too. */
export function renderHome(): string {
  return renderToString(createElement(App))
}

export { SITE_ORIGIN }
