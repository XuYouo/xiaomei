import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ProjectManagement from './components/ProjectManagement';
import APIConfiguration from './components/APIConfiguration';
import QualityReport from './components/QualityReport';
import CalibrationPlaceholder from './components/CalibrationPlaceholder';

function App() {
  const [currentPage, setCurrentPage] = useState('projects');
  const [activeProjectId, setActiveProjectId] = useState(null);

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'projects':
        return (
          <ProjectManagement
            activeProjectId={activeProjectId}
            onSelectProject={setActiveProjectId}
            onOpenReport={() => setCurrentPage('reports')}
          />
        );
      case 'api-config':
        return <APIConfiguration />;
      case 'reports':
        return <QualityReport activeProjectId={activeProjectId} onBackToProjects={() => setCurrentPage('projects')} />;
      case 'calibration':
        return <CalibrationPlaceholder />;
      default:
        return (
          <ProjectManagement
            activeProjectId={activeProjectId}
            onSelectProject={setActiveProjectId}
            onOpenReport={() => setCurrentPage('reports')}
          />
        );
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
