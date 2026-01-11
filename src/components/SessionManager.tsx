import React, { useState, useCallback } from 'react';
import { usePersistence } from '../hooks/usePersistence';
import { useAppContext } from '../context/AppContext';
import './SessionManager.css';

interface SessionManagerProps {
  className?: string;
}

export const SessionManager: React.FC<SessionManagerProps> = ({ className = '' }) => {
  const { state, setAutoSave } = useAppContext();
  const {
    saveConfiguration,
    loadConfiguration,
    getSavedConfigurations,
    deleteConfiguration,
    addToHistory,
    getHistory,
    clearHistory,
    saveUserPreferences,
    getUserPreferences,
    exportData,
    importData,
    getStorageInfo,
    cleanupStorage
  } = usePersistence();

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [configName, setConfigName] = useState('');
  const [importText, setImportText] = useState('');

  // Configuration management
  const handleSaveConfiguration = useCallback(() => {
    if (!configName.trim()) {
      alert('Please enter a configuration name');
      return;
    }
    
    const configId = saveConfiguration(configName.trim());
    if (configId) {
      setConfigName('');
      setShowConfigModal(false);
      alert('Configuration saved successfully!');
    }
  }, [configName, saveConfiguration]);

  const handleLoadConfiguration = useCallback((configId: string) => {
    const success = loadConfiguration(configId);
    if (success) {
      setShowConfigModal(false);
      alert('Configuration loaded successfully!');
    }
  }, [loadConfiguration]);

  const handleDeleteConfiguration = useCallback((configId: string) => {
    if (window.confirm('Are you sure you want to delete this configuration?')) {
      const success = deleteConfiguration(configId);
      if (success) {
        alert('Configuration deleted successfully!');
      }
    }
  }, [deleteConfiguration]);

  // History management
  const handleSaveToHistory = useCallback(() => {
    const historyId = addToHistory();
    if (historyId) {
      alert('Comparison saved to history!');
    }
  }, [addToHistory]);

  const handleClearHistory = useCallback(() => {
    if (window.confirm('Are you sure you want to clear all history?')) {
      const success = clearHistory();
      if (success) {
        alert('History cleared successfully!');
      }
    }
  }, [clearHistory]);

  // Settings management
  const handleSaveSettings = useCallback(() => {
    const preferences = getUserPreferences();
    const success = saveUserPreferences({
      ...preferences,
      autoSave: state.autoSaveEnabled
    });
    
    if (success) {
      setShowSettingsModal(false);
      alert('Settings saved successfully!');
    }
  }, [getUserPreferences, saveUserPreferences, state.autoSaveEnabled]);

  // Data export/import
  const handleExportData = useCallback(() => {
    const data = exportData();
    if (data) {
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `refree-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }, [exportData]);

  const handleImportData = useCallback(() => {
    if (!importText.trim()) {
      alert('Please paste the data to import');
      return;
    }
    
    const success = importData(importText);
    if (success) {
      setImportText('');
      alert('Data imported successfully!');
    }
  }, [importText, importData]);

  const configurations = getSavedConfigurations();
  const history = getHistory();
  const storageInfo = getStorageInfo();
  const preferences = getUserPreferences();

  return (
    <div className={`session-manager ${className}`}>
      <div className="session-status">
        <div className="status-item">
          <span className="status-label">Auto-save:</span>
          <span className={`status-value ${state.autoSaveEnabled ? 'enabled' : 'disabled'}`}>
            {state.autoSaveEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
        
        {state.lastSaved && (
          <div className="status-item">
            <span className="status-label">Last saved:</span>
            <span className="status-value">
              {state.lastSaved.toLocaleTimeString()}
            </span>
          </div>
        )}
        
        <div className="status-item">
          <span className="status-label">Storage:</span>
          <span className="status-value">
            {storageInfo.percentage.toFixed(1)}% used
          </span>
        </div>
      </div>

      <div className="session-actions">
        <button 
          className="action-button primary"
          onClick={() => setShowConfigModal(true)}
        >
          Manage Configs
        </button>
        
        <button 
          className="action-button secondary"
          onClick={() => setShowHistoryModal(true)}
        >
          View History
        </button>
        
        <button 
          className="action-button secondary"
          onClick={() => setShowSettingsModal(true)}
        >
          Settings
        </button>
        
        <button 
          className="action-button secondary"
          onClick={handleSaveToHistory}
          disabled={state.selectedServices.length === 0}
        >
          Save to History
        </button>
      </div>

      {/* Configuration Modal */}
      {showConfigModal && (
        <div className="modal-overlay" onClick={() => setShowConfigModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Configuration Management</h3>
              <button 
                className="close-button"
                onClick={() => setShowConfigModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="save-section">
                <h4>Save Current Configuration</h4>
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="Configuration name"
                    value={configName}
                    onChange={e => setConfigName(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSaveConfiguration()}
                  />
                  <button 
                    className="action-button primary"
                    onClick={handleSaveConfiguration}
                  >
                    Save
                  </button>
                </div>
              </div>
              
              <div className="load-section">
                <h4>Saved Configurations ({configurations.length})</h4>
                <div className="config-list">
                  {configurations.length === 0 ? (
                    <p className="empty-message">No saved configurations</p>
                  ) : (
                    configurations.map(config => (
                      <div key={config.id} className="config-item">
                        <div className="config-info">
                          <span className="config-name">{config.name}</span>
                          <span className="config-date">
                            {config.updatedAt.toLocaleDateString()}
                          </span>
                        </div>
                        <div className="config-actions">
                          <button 
                            className="action-button small primary"
                            onClick={() => handleLoadConfiguration(config.id)}
                          >
                            Load
                          </button>
                          <button 
                            className="action-button small danger"
                            onClick={() => handleDeleteConfiguration(config.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Comparison History</h3>
              <button 
                className="close-button"
                onClick={() => setShowHistoryModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="history-actions">
                <button 
                  className="action-button danger"
                  onClick={handleClearHistory}
                  disabled={history.length === 0}
                >
                  Clear All History
                </button>
              </div>
              
              <div className="history-list">
                {history.length === 0 ? (
                  <p className="empty-message">No comparison history</p>
                ) : (
                  history.map(item => (
                    <div key={item.id} className="history-item">
                      <div className="history-info">
                        <span className="history-name">{item.name}</span>
                        <span className="history-date">
                          {item.timestamp.toLocaleDateString()} {item.timestamp.toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="history-summary">
                        <span>Services: {item.summary.totalServices}</span>
                        <span>Top: {item.summary.topRecommendation}</span>
                        <span>Avg Score: {item.summary.avgScore}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div className="modal-overlay" onClick={() => setShowSettingsModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Settings</h3>
              <button 
                className="close-button"
                onClick={() => setShowSettingsModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="settings-section">
                <h4>Persistence Settings</h4>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={state.autoSaveEnabled}
                    onChange={e => setAutoSave(e.target.checked)}
                  />
                  Enable auto-save
                </label>
                
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={state.autoRefresh}
                    onChange={e => {/* Handle auto-refresh toggle */}}
                  />
                  Enable auto-refresh
                </label>
              </div>
              
              <div className="settings-section">
                <h4>Storage Management</h4>
                <div className="storage-info">
                  <p>Used: {(storageInfo.used / 1024).toFixed(1)} KB</p>
                  <p>Available: {(storageInfo.available / 1024).toFixed(1)} KB</p>
                  <div className="storage-bar">
                    <div 
                      className="storage-fill"
                      style={{ width: `${storageInfo.percentage}%` }}
                    />
                  </div>
                </div>
                <button 
                  className="action-button secondary"
                  onClick={cleanupStorage}
                >
                  Cleanup Old Data
                </button>
              </div>
              
              <div className="settings-section">
                <h4>Data Export/Import</h4>
                <div className="export-import">
                  <button 
                    className="action-button secondary"
                    onClick={handleExportData}
                  >
                    Export Data
                  </button>
                  
                  <div className="import-section">
                    <textarea
                      placeholder="Paste exported data here to import..."
                      value={importText}
                      onChange={e => setImportText(e.target.value)}
                      rows={4}
                    />
                    <button 
                      className="action-button secondary"
                      onClick={handleImportData}
                      disabled={!importText.trim()}
                    >
                      Import Data
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="settings-actions">
                <button 
                  className="action-button primary"
                  onClick={handleSaveSettings}
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionManager;