import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Learn from './pages/Learn'
import ProgressPage from './pages/Progress'
import References from './pages/References'
import NotFound from './pages/NotFound'

const TrainerPage = lazy(() => import('./trainer/TrainerPage'))
const LessonPage = lazy(() => import('./lesson/LessonPage'))

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<div className="container page-head subtle">…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/:lessonId" element={<LessonPage />} />
          <Route path="/trainer" element={<TrainerPage />} />
          <Route path="/trainer/:plantId" element={<TrainerPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/references" element={<References />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
