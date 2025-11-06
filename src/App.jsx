import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import PaperWriter from './pages/PaperWriter'
import PaperTemplates from './pages/PaperTemplates'
import AIFeedback from './pages/AIFeedback'
import Settings from './pages/Settings'
import LiteratureSearch from './pages/LiteratureSearch'
import LiteratureDetail from './pages/LiteratureDetail'
import SavedPapers from './pages/SavedPapers'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}> 
        <Route index element={<HomePage />} />
        <Route path="writer" element={<PaperWriter />} />
        <Route path="templates" element={<PaperTemplates />} />
        <Route path="feedback" element={<AIFeedback />} />
        <Route path="settings" element={<Settings />} />
        <Route path="literature" element={<LiteratureSearch />} />
        <Route path="literature/:id" element={<LiteratureDetail />} />
        <Route path="saved-papers" element={<SavedPapers />} />
      </Route>
    </Routes>
  )
}

export default App