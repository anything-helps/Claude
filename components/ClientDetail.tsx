import React, { useState } from 'react';
import type { Client, Update } from '../types';
import { ClientStatus } from '../types';
import OnboardingProgress from './OnboardingProgress';
import UpdatesTab from './UpdatesTab';
import StabilityPlanSection from './StabilityPlanSection';
import FcsAssessmentsSection from './FcsAssessmentsSection';
import EtrSection from './EtrSection';
import EligibilitySection from './EligibilitySection';
import DocumentsSection from './DocumentsSection';
import ContactLogSection from './ContactLogSection';
import DiscussionsSection from './DiscussionsSection';
import DisenrollmentSection from './DisenrollmentSection';
import { summarizeClientUpdates } from '../services/geminiService';

interface ClientDetailProps {
  client: Client;
  updates: Update[];
  onAddUpdate: (update: any) => void;
  onUpdateClient: (clientId: string, updates: Partial<Client>) => void;
  dataHooks: any; // All the data hooks passed down
}

export default function ClientDetail({ client, updates, onAddUpdate, onUpdateClient, dataHooks }: ClientDetailProps) {
  const [activeTab, setActiveTab] = useState('updates');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  const tabs = [
    { id: 'updates', label: 'Updates', icon: '📝' },
    { id: 'plan', label: 'Plan', icon: '🎯' },
    { id: 'assessments', label: 'Assessments', icon: '📊' },
    { id: 'etr', label: 'ETR', icon: '⚠️' },
    { id: 'eligibility', label: 'Eligibility', icon: '✓' },
    { id: 'documents', label: 'Documents', icon: '📎' },
    { id: 'contact', label: 'Contact Log', icon: '📞' },
    { id: 'discussions', label: 'Discussions', icon: '💬' },
    ...(client.status === ClientStatus.Active ? [{ id: 'disenroll', label: 'Disenrollment', icon: '🚪' }] : [])
  ];

  const getStatusBadgeColor = (status: ClientStatus) => {
    switch (status) {
      case ClientStatus.Active:
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case ClientStatus.Onboarding:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const handleGenerateSummary = async () => {
    setIsLoadingSummary(true);
    try {
      const summary = await summarizeClientUpdates(updates);
      setAiSummary(summary);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to generate summary');
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const handleStatusChange = (newStatus: ClientStatus) => {
    onUpdateClient(client.id, { status: newStatus });
    setShowStatusModal(false);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800">
      {/* Client Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {client.firstName} {client.lastName}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              DOB: {client.dateOfBirth} | Case Manager: {client.caseManager}
            </p>
            <div className="flex items-center space-x-2 mt-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeColor(client.status)}`}>
                {client.status}
              </span>
              {client.housingStatus && (
                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded-full text-sm font-medium">
                  {client.housingStatus}
                </span>
              )}
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={handleGenerateSummary}
              disabled={isLoadingSummary}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 flex items-center space-x-2"
            >
              <span>✨</span>
              <span>{isLoadingSummary ? 'Generating...' : 'AI Summary'}</span>
            </button>
            <button
              onClick={() => setShowStatusModal(true)}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Change Status
            </button>
          </div>
        </div>

        {/* AI Summary Display */}
        {aiSummary && (
          <div className="mt-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-semibold text-purple-900 dark:text-purple-300 mb-2">AI Summary</h4>
                <p className="text-sm text-purple-800 dark:text-purple-400 whitespace-pre-wrap">{aiSummary}</p>
              </div>
              <button
                onClick={() => setAiSummary(null)}
                className="text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Onboarding Progress */}
        {client.status === ClientStatus.Onboarding && client.onboardingStatus && (
          <div className="mt-4">
            <OnboardingProgress status={client.onboardingStatus} />
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <nav className="flex space-x-1 px-6" style={{ minWidth: 'max-content' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
                ${activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }
              `}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'updates' && (
          <UpdatesTab
            clientId={client.id}
            updates={updates}
            onAddUpdate={onAddUpdate}
            caseManager={client.caseManager}
          />
        )}
        {activeTab === 'plan' && (
          <StabilityPlanSection
            clientId={client.id}
            {...dataHooks}
          />
        )}
        {activeTab === 'assessments' && (
          <FcsAssessmentsSection
            clientId={client.id}
            {...dataHooks}
          />
        )}
        {activeTab === 'etr' && (
          <EtrSection
            clientId={client.id}
            updates={updates}
            {...dataHooks}
          />
        )}
        {activeTab === 'eligibility' && (
          <EligibilitySection
            client={client}
            onUpdateClient={onUpdateClient}
            {...dataHooks}
          />
        )}
        {activeTab === 'documents' && (
          <DocumentsSection
            clientId={client.id}
            {...dataHooks}
          />
        )}
        {activeTab === 'contact' && (
          <ContactLogSection
            clientId={client.id}
            caseManager={client.caseManager}
            {...dataHooks}
          />
        )}
        {activeTab === 'discussions' && (
          <DiscussionsSection
            clientId={client.id}
            {...dataHooks}
          />
        )}
        {activeTab === 'disenroll' && (
          <DisenrollmentSection
            client={client}
            {...dataHooks}
          />
        )}
      </div>

      {/* Change Status Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Change Client Status
            </h3>
            <div className="space-y-2">
              {Object.values(ClientStatus).map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status)}
                  className="w-full px-4 py-3 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeColor(status)}`}>
                    {status}
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowStatusModal(false)}
              className="mt-4 w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
