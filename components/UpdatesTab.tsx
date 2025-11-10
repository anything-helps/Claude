import React, { useState } from 'react';
import type { Update } from '../types';
import VoiceServiceLogModal from './VoiceServiceLogModal';

interface UpdatesTabProps {
  clientId: string;
  updates: Update[];
  onAddUpdate: (update: any) => void;
  caseManager: string;
}

export default function UpdatesTab({ clientId, updates, onAddUpdate, caseManager }: UpdatesTabProps) {
  const [newUpdateContent, setNewUpdateContent] = useState('');
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  const handleAddTextUpdate = () => {
    if (!newUpdateContent.trim()) return;

    onAddUpdate({
      clientId,
      author: caseManager,
      type: 'text',
      content: newUpdateContent
    });

    setNewUpdateContent('');
  };

  const handleVoiceUpdate = (darpNote: any) => {
    onAddUpdate({
      clientId,
      author: caseManager,
      type: 'darp',
      darpNote
    });
    setShowVoiceModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Add Update Form */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-gray-900 dark:text-white">Add Update</h3>
        <textarea
          value={newUpdateContent}
          onChange={(e) => setNewUpdateContent(e.target.value)}
          placeholder="Enter update details..."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        <div className="flex space-x-2">
          <button
            onClick={handleAddTextUpdate}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            Add Update
          </button>
          <button
            onClick={() => setShowVoiceModal(true)}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors flex items-center space-x-2"
          >
            <span>🎤</span>
            <span>Log with Voice</span>
          </button>
        </div>
      </div>

      {/* Updates List */}
      <div className="space-y-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">Update History</h3>
        {updates.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No updates yet
          </p>
        ) : (
          <div className="space-y-4">
            {updates.map((update) => (
              <div
                key={update.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="font-medium text-gray-900 dark:text-white">{update.author}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-sm ml-2">{update.date}</span>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    update.type === 'darp'
                      ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400'
                      : update.type === 'system'
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-400'
                      : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
                  }`}>
                    {update.type.toUpperCase()}
                  </span>
                </div>

                {update.type === 'darp' && update.darpNote ? (
                  <div className="space-y-3 mt-3">
                    <div>
                      <h5 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">Description</h5>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">{update.darpNote.description}</p>
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">Assessment</h5>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">{update.darpNote.assessment}</p>
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">Response</h5>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">{update.darpNote.response}</p>
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">Plan</h5>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">{update.darpNote.plan}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-900 dark:text-white text-sm mt-2">{update.content}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Voice Service Log Modal */}
      {showVoiceModal && (
        <VoiceServiceLogModal
          onClose={() => setShowVoiceModal(false)}
          onSave={handleVoiceUpdate}
        />
      )}
    </div>
  );
}
