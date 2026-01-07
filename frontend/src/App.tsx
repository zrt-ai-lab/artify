import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Templates from './pages/Templates';
import History from './pages/History';
import Settings from './pages/Settings';
import Help from './pages/Help';
import { NewsCover, SocialPoster, VideoCover } from './pages/ContentCreator';
import ArticleIllustrator from './pages/ArticleIllustrator';
import ChatImage from './pages/ChatImage';
import PPTGenerator from './pages/PPTGenerator';
import CreativeStudio from './pages/CreativeStudio';

function App() {
  return (
    <Router>
      <Routes>
        {/* 首页 - 产品介绍 */}
        <Route path="/" element={<Landing />} />
        
        {/* AI早简报工作流 */}
        <Route path="/news" element={<Home />} />
        
        {/* AI 智能创作 */}
        <Route path="/studio" element={<CreativeStudio />} />
        <Route path="/chat" element={<ChatImage />} />
        <Route path="/ppt" element={<PPTGenerator />} />
        
        {/* 内容创作 */}
        <Route path="/news-cover" element={<NewsCover />} />
        <Route path="/social-poster" element={<SocialPoster />} />
        <Route path="/video-cover" element={<VideoCover />} />
        <Route path="/article-image" element={<ArticleIllustrator />} />
        
        {/* 资源管理 */}
        <Route path="/templates" element={<Templates />} />
        <Route path="/history" element={<History />} />
        
        {/* 系统 */}
        <Route path="/settings" element={<Settings />} />
        <Route path="/help" element={<Help />} />
      </Routes>
    </Router>
  );
}

export default App;
