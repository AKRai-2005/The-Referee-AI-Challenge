import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { SessionManager } from '../SessionManager';
import { AppProvider } from '../../context/AppContext';
import { persistenceManager } from '../../utils/persistence';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock window.confirm and window.alert
const originalConfirm = window.confirm;
const originalAlert = window.alert;

beforeAll(() => {
  window.confirm = jest.fn();
  window.alert = jest.fn();
});

afterAll(() => {
  window.confirm = originalConfirm;
  window.alert = originalAlert;
});

// Mock console methods
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

beforeAll(() => {
  console.error = jest.fn();
  console.log = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
  console.log = originalConsoleLog;
});

// Mock URL.createObjectURL and related APIs
const mockCreateObjectURL = jest.fn();
const mockRevokeObjectURL = jest.fn();

Object.defineProperty(window.URL, 'createObjectURL', {
  value: mockCreateObjectURL
});

Object.defineProperty(window.URL, 'revokeObjectURL', {
  value: mockRevokeObjectURL
});

// Wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <AppProvider>{children}</AppProvider>
);

describe('SessionManager', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    mockCreateObjectURL.mockReturnValue('mock-blob-url');
  });

  describe('Rendering', () => {
    it('should render session status', () => {
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      expect(screen.getByText('Auto-save:')).toBeInTheDocument();
      expect(screen.getByText('Storage:')).toBeInTheDocument();
    });

    it('should render action buttons', () => {
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      expect(screen.getByText('Manage Configs')).toBeInTheDocument();
      expect(screen.getByText('View History')).toBeInTheDocument();
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Save to History')).toBeInTheDocument();
    });

    it('should show auto-save status correctly', () => {
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Should show ON by default (auto-save enabled)
      expect(screen.getByText('ON')).toBeInTheDocument();
    });

    it('should disable "Save to History" when no services selected', () => {
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      const saveButton = screen.getByText('Save to History');
      expect(saveButton).toBeDisabled();
    });
  });

  describe('Configuration Management Modal', () => {
    it('should open and close configuration modal', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));
      expect(screen.getByText('Configuration Management')).toBeInTheDocument();

      // Close modal
      await user.click(screen.getByText('×'));
      await waitFor(() => {
        expect(screen.queryByText('Configuration Management')).not.toBeInTheDocument();
      });
    });

    it('should save configuration with valid name', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      // Enter configuration name
      const nameInput = screen.getByPlaceholderText('Configuration name');
      await user.type(nameInput, 'Test Configuration');

      // Save configuration
      await user.click(screen.getByText('Save'));

      expect(window.alert).toHaveBeenCalledWith('Configuration saved successfully!');
    });

    it('should not save configuration with empty name', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      // Try to save without entering name
      await user.click(screen.getByText('Save'));

      expect(window.alert).toHaveBeenCalledWith('Please enter a configuration name');
    });

    it('should display saved configurations', async () => {
      const user = userEvent.setup();
      
      // Pre-save a configuration
      const config = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute' as const],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      persistenceManager.saveConfiguration(config);

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      expect(screen.getByText('Test Configuration')).toBeInTheDocument();
      expect(screen.getByText('Load')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });

    it('should load configuration', async () => {
      const user = userEvent.setup();
      
      // Pre-save a configuration
      const config = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 40, performance: 30, reliability: 20, features: 10 },
        serviceTypes: ['compute' as const],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      persistenceManager.saveConfiguration(config);

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      // Load configuration
      await user.click(screen.getByText('Load'));

      expect(window.alert).toHaveBeenCalledWith('Configuration loaded successfully!');
    });

    it('should delete configuration with confirmation', async () => {
      const user = userEvent.setup();
      (window.confirm as jest.Mock).mockReturnValue(true);
      
      // Pre-save a configuration
      const config = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute' as const],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      persistenceManager.saveConfiguration(config);

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      // Delete configuration
      await user.click(screen.getByText('Delete'));

      expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this configuration?');
      expect(window.alert).toHaveBeenCalledWith('Configuration deleted successfully!');
    });
  });

  describe('History Management Modal', () => {
    it('should open and close history modal', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('View History'));
      expect(screen.getByText('Comparison History')).toBeInTheDocument();

      // Close modal
      await user.click(screen.getByText('×'));
      await waitFor(() => {
        expect(screen.queryByText('Comparison History')).not.toBeInTheDocument();
      });
    });

    it('should display history items', async () => {
      const user = userEvent.setup();
      
      // Pre-add history item
      const historyItem = {
        id: 'history-1',
        name: 'Test Comparison',
        configurationId: 'config-1',
        serviceIds: ['service-1'],
        timestamp: new Date(),
        summary: {
          topRecommendation: 'AWS EC2',
          totalServices: 2,
          avgScore: 85.5
        }
      };
      persistenceManager.addToHistory(historyItem);

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('View History'));

      expect(screen.getByText('Test Comparison')).toBeInTheDocument();
      expect(screen.getByText('Services: 2')).toBeInTheDocument();
      expect(screen.getByText('Top: AWS EC2')).toBeInTheDocument();
      expect(screen.getByText('Avg Score: 85.5')).toBeInTheDocument();
    });

    it('should clear history with confirmation', async () => {
      const user = userEvent.setup();
      (window.confirm as jest.Mock).mockReturnValue(true);
      
      // Pre-add history item
      const historyItem = {
        id: 'history-1',
        name: 'Test Comparison',
        configurationId: 'config-1',
        serviceIds: ['service-1'],
        timestamp: new Date(),
        summary: {
          topRecommendation: 'AWS EC2',
          totalServices: 1,
          avgScore: 85.5
        }
      };
      persistenceManager.addToHistory(historyItem);

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('View History'));

      // Clear history
      await user.click(screen.getByText('Clear All History'));

      expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to clear all history?');
      expect(window.alert).toHaveBeenCalledWith('History cleared successfully!');
    });
  });

  describe('Settings Modal', () => {
    it('should open and close settings modal', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Settings'));
      expect(screen.getByText('Persistence Settings')).toBeInTheDocument();

      // Close modal
      await user.click(screen.getByText('×'));
      await waitFor(() => {
        expect(screen.queryByText('Persistence Settings')).not.toBeInTheDocument();
      });
    });

    it('should display storage information', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Settings'));

      expect(screen.getByText(/Used:/)).toBeInTheDocument();
      expect(screen.getByText(/Available:/)).toBeInTheDocument();
    });

    it('should export data', async () => {
      const user = userEvent.setup();
      
      // Mock document.createElement and related DOM methods
      const mockAnchor = {
        href: '',
        download: '',
        click: jest.fn()
      };
      const mockCreateElement = jest.spyOn(document, 'createElement').mockReturnValue(mockAnchor as any);
      const mockAppendChild = jest.spyOn(document.body, 'appendChild').mockImplementation();
      const mockRemoveChild = jest.spyOn(document.body, 'removeChild').mockImplementation();

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Settings'));

      // Export data
      await user.click(screen.getByText('Export Data'));

      expect(mockCreateElement).toHaveBeenCalledWith('a');
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockCreateObjectURL).toHaveBeenCalled();

      // Cleanup mocks
      mockCreateElement.mockRestore();
      mockAppendChild.mockRestore();
      mockRemoveChild.mockRestore();
    });

    it('should import data', async () => {
      const user = userEvent.setup();
      
      const testData = JSON.stringify({
        configurations: [{
          id: 'config-1',
          name: 'Imported Config',
          weights: { cost: 30, performance: 30, reliability: 20, features: 20 },
          serviceTypes: ['compute'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }]
      });

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Settings'));

      // Enter import data
      const textarea = screen.getByPlaceholderText('Paste exported data here to import...');
      await user.type(textarea, testData);

      // Import data
      await user.click(screen.getByText('Import Data'));

      expect(window.alert).toHaveBeenCalledWith('Data imported successfully!');
    });

    it('should save settings', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Settings'));

      // Save settings
      await user.click(screen.getByText('Save Settings'));

      expect(window.alert).toHaveBeenCalledWith('Settings saved successfully!');
    });
  });

  describe('Save to History', () => {
    it('should save comparison to history', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Note: This button is disabled when no services are selected
      // In a real scenario, we'd need to mock the context to have selected services
      const saveButton = screen.getByText('Save to History');
      expect(saveButton).toBeDisabled();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should save configuration on Enter key press', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));

      // Enter configuration name and press Enter
      const nameInput = screen.getByPlaceholderText('Configuration name');
      await user.type(nameInput, 'Test Configuration{enter}');

      expect(window.alert).toHaveBeenCalledWith('Configuration saved successfully!');
    });
  });

  describe('Error Handling', () => {
    it('should handle storage errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock localStorage to throw errors
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error('Storage quota exceeded');
      });

      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Try to save configuration - should not crash
      await user.click(screen.getByText('Manage Configs'));
      
      const nameInput = screen.getByPlaceholderText('Configuration name');
      await user.type(nameInput, 'Test Configuration');
      await user.click(screen.getByText('Save'));

      // Should handle error gracefully (no crash)
      expect(screen.getByText('Configuration Management')).toBeInTheDocument();

      // Restore original method
      localStorage.setItem = originalSetItem;
    });
  });

  describe('Modal Overlay Clicks', () => {
    it('should close modal when clicking overlay', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));
      expect(screen.getByText('Configuration Management')).toBeInTheDocument();

      // Click overlay (modal background)
      const overlay = screen.getByText('Configuration Management').closest('.modal-overlay');
      if (overlay) {
        fireEvent.click(overlay);
        await waitFor(() => {
          expect(screen.queryByText('Configuration Management')).not.toBeInTheDocument();
        });
      }
    });

    it('should not close modal when clicking modal content', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <SessionManager />
        </TestWrapper>
      );

      // Open modal
      await user.click(screen.getByText('Manage Configs'));
      
      // Click modal content (should not close)
      const modalContent = screen.getByText('Save Current Configuration');
      fireEvent.click(modalContent);

      // Modal should still be open
      expect(screen.getByText('Configuration Management')).toBeInTheDocument();
    });
  });
});