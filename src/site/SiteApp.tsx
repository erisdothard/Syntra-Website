import { DemoRequestProvider } from '../components/demo-request/DemoRequestProvider'
import { findCaseStudy, findServiceDetail } from './content'
import { findGuide } from './guides'
import type { PageMeta } from './pages'
import { SiteLayout } from './SiteLayout'
import { About } from './pages/About'
import { Blueprint } from './pages/Blueprint'
import { Government } from './pages/Government'
import { Guide, Guides } from './pages/Guides'
import { ServiceDetail } from './pages/ServiceDetail'
import { Services } from './pages/Services'
import { Start } from './pages/Start'
import { CaseStudy, Work } from './pages/Work'

function PageBody({ page }: { page: PageMeta }) {
  switch (page.key) {
    case 'start':
      return <Start />
    case 'blueprint':
      return <Blueprint />
    case 'about':
      return <About />
    case 'government':
      return <Government />
    case 'services':
      return <Services />
    case 'work':
      return <Work />
    case 'guides':
      return <Guides />
    case 'guide': {
      const guide = findGuide(page.slug)
      if (!guide) throw new Error(`No guide for slug "${page.slug}"`)
      return <Guide guide={guide} />
    }
    case 'service': {
      const detail = findServiceDetail(page.slug)
      if (!detail) throw new Error(`No service page for slug "${page.slug}"`)
      return <ServiceDetail detail={detail} />
    }
    case 'case': {
      const study = findCaseStudy(page.slug)
      if (!study) throw new Error(`No case study for slug "${page.slug}"`)
      return <CaseStudy study={study} />
    }
  }
}

/** Root of every addressed page. Rendered to HTML at build and hydrated in the browser. */
export function SiteApp({ page }: { page: PageMeta }) {
  return (
    <DemoRequestProvider>
      <SiteLayout path={page.path}>
        <PageBody page={page} />
      </SiteLayout>
    </DemoRequestProvider>
  )
}
