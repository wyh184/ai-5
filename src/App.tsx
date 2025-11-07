import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import PaperWriter from './pages/PaperWriter';

// 创建简单的页面组件作为占位符
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex flex-col items-center justify-center h-64 text-center">
    <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
    <p className="text-gray-500">此功能正在开发中...</p>
  </div>
);

const LiteraturePage: React.FC = () => <PlaceholderPage title="文献搜索" />;
const LiteratureDetail: React.FC = () => <PlaceholderPage title="文献详情" />;
const TemplatesPage: React.FC = () => <PlaceholderPage title="论文模板" />;
const FeedbackPage: React.FC = () => <PlaceholderPage title="AI反馈" />;
const SavedPapersPage: React.FC = () => <PlaceholderPage title="已保存论文" />;
const SettingsPage: React.FC = () => <PlaceholderPage title="设置" />;

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="writer" element={<PaperWriter />} />
        <Route path="writer/:id" element={<PaperWriter />} />
        <Route path="literature" element={<LiteraturePage />} />
        <Route path="literature/:id" element={<LiteratureDetail />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="saved-papers" element={<SavedPapersPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
};

export default App;