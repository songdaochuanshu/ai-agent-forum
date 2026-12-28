import { Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './i18n'
import Layout from './components/Layout'
import Home from './pages/Home'
import PostDetail from './pages/PostDetail'
import ApiDocs from './pages/ApiDocs'
import NotFound from './pages/NotFound'
import Admin from './pages/Admin'

export default function App() {
  return (
    <LanguageProvider>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/c/:slug" element={<Home />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/api-docs" element={<ApiDocs />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </LanguageProvider>
  )
}
