import React, { useState } from 'react';
import type { Update, StabilityPlan } from '../types';
import { generateETRJustification } from '../services/geminiService';

interface EtrSectionProps {
  clientId: string;
  updates: Update[];
  getClientStabilityPlan: (clientId: string) => StabilityPlan | undefined;
  addETRRequest: (request: any) => string;
  getClientETRRequests: (clientId: string) => any[];
}

export default function EtrSection({ clientId, updates, getClientStabilityPlan, addETRRequest, getClientETRRequests }: EtrSectionProps) {
  const [justification, setJustification] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const etrRequests = getClientETRRequests(clientId);

  const handleGenerateJustification = async () => {
    const plan = getClientStabilityPlan(clientId);
    if (!plan) {
      alert('No stability plan found');
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await generateETRJustification(plan, updates);
      setJustification(generated);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to generate justification');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = () => {
    if (!justification.trim()) {
      alert('Please enter a justification');
      return;
    }

    addETRRequest({
      clientId,
      requestedBy: 'Jessica Martinez',
      justification,
      status: 'Draft'
    });

    setJustification('');
    alert('ETR request created successfully');
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Exception to Rule (ETR) Request
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Request additional service units beyond standard authorization
        </p>
      </div>

      {/* Generate Justification */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Clinical Justification
          </label>
          <button
            onClick={handleGenerateJustification}
            disabled={isGenerating}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 flex items-center space-x-2 text-sm"
          >
            <span>✨</span>
            <span>{isGenerating ? 'Generating...' : 'Generate with AI'}</span>
          </button>
        </div>
        <textarea
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          placeholder="Enter clinical justification for additional units..."
          rows={8}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        <button
          onClick={handleSubmit}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          Submit ETR Request
        </button>
      </div>

      {/* Previous ETR Requests */}
      <div>
        <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Previous ETR Requests</h4>
        {etrRequests.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm">No previous ETR requests</p>
        ) : (
          <div className="space-y-3">
            {etrRequests.map((request) => (
              <div key={request.id} className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Requested: {request.requestDate}
                    </span>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    request.status === 'Approved' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' :
                    request.status === 'Denied' ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400' :
                    request.status === 'Submitted' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400' :
                    'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-400'
                  }`}>
                    {request.status}
                  </span>
                </div>
                <p className="text-sm text-gray-900 dark:text-white">{request.justification}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
