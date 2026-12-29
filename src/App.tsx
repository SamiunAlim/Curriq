import { LazyMotion, MotionConfig } from 'framer-motion'
import { lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import { AppLayout, RootLayout } from '@/components/layout'
import { SessionProvider } from '@/components/session'
import { Empty } from '@/components/shared'
import { ToastProvider } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/ui/skeleton'
import { useReady } from '@/hooks/useData'
import Landing from '@/pages/Landing'

const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Demand = lazy(() => import('@/pages/Demand'))
const Employers = lazy(() => import('@/pages/Employers'))
const EmployerNew = lazy(() => import('@/pages/EmployerNew'))
const Programs = lazy(() => import('@/pages/Programs'))
const Program = lazy(() => import('@/pages/Program'))
const Recommendations = lazy(() => import('@/pages/Recommendations'))
const Coach = lazy(() => import('@/pages/Coach'))
const Outcomes = lazy(() => import('@/pages/Outcomes'))
const Settings = lazy(() => import('@/pages/Settings'))
const Admin = lazy(() => import('@/pages/Admin'))
const Audit = lazy(() => import('@/pages/Audit'))
const Features = lazy(() => import('@/pages/Features'))
const Demo = lazy(() => import('@/pages/Demo'))
const DataPage = lazy(() => import('@/pages/Data'))
const Security = lazy(() => import('@/pages/Security'))
const Architecture = lazy(() => import('@/pages/Architecture'))
const Presentation = lazy(() => import('@/pages/Presentation'))
const Pitchdeck = lazy(() => import('@/pages/Pitchdeck'))
const Docs = lazy(() => import('@/pages/Docs'))
const Launch = lazy(() => import('@/pages/Launch'))
const NotFound = lazy(() => import('@/pages/NotFound'))

/** Pages that read the database wait here until the demo data is loaded. */
function DataGate() {
  const { t } = useTranslation()
  const state = useReady()
  if (state === 'loading') return <PageSkeleton />
  if (state === 'error') return <div className="page"><Empty title={t('common.error')} body={t('common.errorBody')} action={<Button onClick={() => window.location.reload()}>{t('common.reload')}</Button>} /></div>
  return <Outlet />
}
export default function App() {
  return (
    <LazyMotion strict features={() => import('@/lib/motion').then((x) => x.default)}><MotionConfig reducedMotion="user"><BrowserRouter><SessionProvider><ToastProvider><Routes><Route element={<RootLayout />}>
      <Route index element={<Landing />} />
      <Route path="features" element={<Features />} />
      <Route path="demo-user" element={<Demo kind="student" />} />
      <Route path="demo-admin" element={<Demo kind="admin" />} />
      <Route path="data" element={<DataPage />} />
      <Route path="security" element={<Security />} />
      <Route path="architecture" element={<Architecture />} />
      <Route path="presentation" element={<Presentation />} />
      <Route path="pitchdeck" element={<Pitchdeck />} />
      <Route path="docs" element={<Docs />} />
      <Route path="launch" element={<Launch />} />
      <Route element={<AppLayout />}><Route element={<DataGate />}>
        <Route path="app" element={<Dashboard />} />
        <Route path="app/demand" element={<Demand />} />
        <Route path="app/employers" element={<Employers />} />
        <Route path="app/employers/new" element={<EmployerNew />} />
        <Route path="app/programs" element={<Programs />} />
        <Route path="app/programs/:slug" element={<Program />} />
        <Route path="app/programs/:slug/recommendations" element={<Recommendations />} />
        <Route path="app/coach" element={<Coach />} />
        <Route path="app/outcomes" element={<Outcomes />} />
        <Route path="app/settings" element={<Settings />} />
        <Route path="admin" element={<Admin />} />
        <Route path="audit" element={<Audit />} />
      </Route></Route>
      <Route path="*" element={<NotFound />} />
    </Route></Routes></ToastProvider></SessionProvider></BrowserRouter></MotionConfig></LazyMotion>
  )
}
