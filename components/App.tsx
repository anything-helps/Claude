import React, { useState } from 'react';
import { useClientData } from '../hooks/useClientData';
import { isConfigured, setGeminiApiKey } from '../services/geminiService';
import Sidebar from './Sidebar';
import Header from './Header';
import DashboardView from './DashboardView';
import ClientList from './ClientList';
import ClientDetail from './ClientDetail';
import FormsView from './FormsView';
import MiraAI from './MiraAI';

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(!isConfigured());

  const dataHooks = useClientData();
  const {
    clients,
    getClient,
    updateClient,
    enrollClient,
    disenrollClient,
    getClientUpdates,
    addUpdate,
    notifications,
    markNotificationRead,
    markAllNotificationsRead
  } = dataHooks;

  const selectedClient = selectedClientId ? getClient(selectedClientId) : undefined;

  const handleNavigate = (view: string, clientId?: string) => {
    setCurrentView(view);
    if (clientId) {
      setSelectedClientId(clientId);
    }
  };

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setCurrentView('clients');
  };

  const handleBackToList = () => {
    setSelectedClientId(undefined);
  };

  const handleEnrollClient = (clientData: any) => {
    const newClientId = enrollClient(clientData);
    setSelectedClientId(newClientId);
  };

  const handleNotificationClick = (clientId?: string) => {
    if (clientId) {
      handleSelectClient(clientId);
    }
  };

  const handleApiKeySubmit = (apiKey: string) => {
    setGeminiApiKey(apiKey);
    setShowApiKeyModal(false);
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <Sidebar
        currentView={currentView}
        onNavigate={handleNavigate}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header
          title={
            currentView === 'dashboard' ? 'Dashboard' :
            currentView === 'clients' ? 'Clients' :
            currentView === 'forms' ? 'Forms' :
            currentView === 'mira' ? 'Mira AI' :
            'Pathfinders'
          }
          onMenuClick={() => setIsSidebarOpen(true)}
          onBackClick={selectedClientId && currentView === 'clients' ? handleBackToList : undefined}
          selectedClient={selectedClient}
          notifications={notifications}
          onMarkNotificationRead={markNotificationRead}
          onMarkAllNotificationsRead={markAllNotificationsRead}
          onNotificationClick={handleNotificationClick}
          showApiKeyPrompt={!isConfigured()}
          onConfigureApiKey={() => setShowApiKeyModal(true)}
        />

        {/* View Content */}
        <main className="flex-1 overflow-hidden">
          {currentView === 'dashboard' && (
            <DashboardView
              clients={clients}
              onNavigateToClients={(filter) => handleNavigate('clients')}
              onSelectClient={handleSelectClient}
            />
          )}

          {currentView === 'clients' && (
            <div className="flex h-full">
              {/* Desktop: Two-pane layout. Mobile: Conditional single pane */}
              <div className={`${selectedClientId ? 'hidden md:block' : 'block'} w-full md:w-96 flex-shrink-0`}>
                <ClientList
                  clients={clients}
                  selectedClientId={selectedClientId}
                  onSelectClient={handleSelectClient}
                  onEnrollClient={handleEnrollClient}
                />
              </div>

              {selectedClientId && selectedClient && (
                <div className="flex-1 overflow-hidden">
                  <ClientDetail
                    client={selectedClient}
                    updates={getClientUpdates(selectedClientId)}
                    onAddUpdate={addUpdate}
                    onUpdateClient={updateClient}
                    dataHooks={dataHooks}
                  />
                </div>
              )}

              {!selectedClientId && (
                <div className="hidden md:flex flex-1 items-center justify-center text-gray-500 dark:text-gray-400">
                  <div className="text-center">
                    <div className="text-6xl mb-4">👥</div>
                    <p>Select a client to view details</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentView === 'forms' && <FormsView />}

          {currentView === 'mira' && <MiraAI />}
        </main>
      </div>

      {/* API Key Configuration Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Configure Gemini API Key
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              To use AI features like summaries, voice transcription, and Mira AI, you need to provide
              a Google Gemini API key.
            </p>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-4">
              <p className="text-xs text-blue-800 dark:text-blue-400">
                Get your free API key at{' '}
                <a
                  href="https://makersuite.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-900 dark:hover:text-blue-300"
                >
                  Google AI Studio
                </a>
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const apiKey = formData.get('apiKey') as string;
                if (apiKey.trim()) {
                  handleApiKeySubmit(apiKey.trim());
                }
              }}
            >
              <input
                type="text"
                name="apiKey"
                placeholder="Enter your Gemini API key..."
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4"
              />
              <div className="flex space-x-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  Save
                </button>
                {isConfigured() && (
                  <button
                    type="button"
                    onClick={() => setShowApiKeyModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
              Your API key is stored locally in your browser and is never sent to any server except
              Google's Gemini API.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
