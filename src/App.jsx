import React, { useState } from 'react';
import Layout from './components/Layout';
import ProjectManagement from './components/ProjectManagement';
import APIConfiguration from './components/APIConfiguration';
import QualityReport from './components/QualityReport';

function App() {
  const [currentPage, setCurrentPage] = useState('projects');

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <div className="text-center py-12 text-slate-500">仪表盘功能开发中...</div>;
      case 'projects':
        return <ProjectManagement />;
      case 'api-config':
        return <APIConfiguration />;
      case 'reports':
        return <QualityReport />;
      case 'calibration':
        return <div className="text-center py-12 text-slate-500">标注校准功能开发中...</div>;
      default:
        return <ProjectManagement />;
    }
  };

  return (
    <Layout 
      currentPage={currentPage} 
      onNavigate={setCurrentPage}
    >
      {renderCurrentPage()}
    </Layout>
  );
}

export default App;
