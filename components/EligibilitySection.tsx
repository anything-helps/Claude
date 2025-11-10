import React, { useState } from 'react';
import type { Client } from '../types';
import { checkFCSEligibility } from '../services/geminiService';

interface EligibilitySectionProps {
  client: Client;
  onUpdateClient: (clientId: string, updates: Partial<Client>) => void;
  runEligibilityCheck: (clientId: string, result: any) => void;
}

export default function EligibilitySection({ client, onUpdateClient, runEligibilityCheck }: EligibilitySectionProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleCheckEligibility = async () => {
    setIsChecking(true);
    try {
      const age = new Date().getFullYear() - new Date(client.dateOfBirth).getFullYear();
      const eligibilityResult = await checkFCSEligibility({
        hasMedicaid: !!client.medicaidId,
        age,
        diagnosis: client.tags?.join(', ') || ''
      });

      setResult(eligibilityResult);

      runEligibilityCheck(client.id, {
        clientId: client.id,
        checkDate: new Date().toISOString().split('T')[0],
        ...eligibilityResult
      });
    } catch (error) {
      alert('Failed to check eligibility');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          FCS Eligibility Check
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Verify client meets Foundational Community Supports eligibility criteria
        </p>
      </div>

      {/* Current Status */}
      {client.eligibilityStatus && (
        <div className={`p-4 rounded-lg ${
          client.eligibilityStatus === 'Eligible'
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center space-x-2">
            <span className="text-2xl">{client.eligibilityStatus === 'Eligible' ? '✅' : '❌'}</span>
            <div>
              <h4 className={`font-semibold ${
                client.eligibilityStatus === 'Eligible'
                  ? 'text-green-800 dark:text-green-400'
                  : 'text-red-800 dark:text-red-400'
              }`}>
                {client.eligibilityStatus}
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Last checked: {client.eligibilityCheckDate || 'Never'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Run Check Button */}
      <button
        onClick={handleCheckEligibility}
        disabled={isChecking}
        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50"
      >
        {isChecking ? 'Checking...' : 'Run Eligibility Check'}
      </button>

      {/* Result Display */}
      {result && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3">
          <h4 className="font-semibold text-gray-900 dark:text-white">Eligibility Criteria</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Has Medicaid Coverage</span>
              <span className="text-lg">{result.criteria.hasMedicaid ? '✅' : '❌'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Meets Age Requirement (18+)</span>
              <span className="text-lg">{result.criteria.meetsAgeRequirement ? '✅' : '❌'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">In Target Population</span>
              <span className="text-lg">{result.criteria.inTargetPopulation ? '✅' : '❌'}</span>
            </div>
          </div>
          <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-700 dark:text-gray-300">{result.reason}</p>
          </div>
        </div>
      )}
    </div>
  );
}
