import React, { useState } from 'react';
import type { Client } from '../types';
import { ContactOutcome } from '../types';

interface DisenrollmentSectionProps {
  client: Client;
  getClientContactLogs: (clientId: string) => any[];
  disenrollClient: (clientId: string, reason: string) => void;
}

export default function DisenrollmentSection({ client, getClientContactLogs, disenrollClient }: DisenrollmentSectionProps) {
  const [reason, setReason] = useState('');
  const contactLogs = getClientContactLogs(client.id);

  // Check due diligence requirements
  const checkDueDiligence = () => {
    const unsuccessfulAttempts = contactLogs.filter(
      log => log.outcome !== ContactOutcome.Successful
    );

    // Get unique methods used
    const methodsUsed = new Set(unsuccessfulAttempts.map(log => log.method));

    // Calculate time span
    if (unsuccessfulAttempts.length === 0) {
      return {
        meetsRequirements: false,
        attemptCount: 0,
        methodCount: 0,
        weeksSpan: 0,
        message: 'No unsuccessful contact attempts logged'
      };
    }

    const dates = unsuccessfulAttempts.map(log => new Date(log.date).getTime());
    const minDate = Math.min(...dates);
    const maxDate = Math.max(...dates);
    const daysDiff = (maxDate - minDate) / (1000 * 60 * 60 * 24);
    const weeksSpan = daysDiff / 7;

    const meetsRequirements =
      unsuccessfulAttempts.length >= 4 &&
      methodsUsed.size >= 2 &&
      weeksSpan >= 6;

    return {
      meetsRequirements,
      attemptCount: unsuccessfulAttempts.length,
      methodCount: methodsUsed.size,
      weeksSpan: Math.round(weeksSpan * 10) / 10,
      message: meetsRequirements
        ? 'Due diligence requirements met'
        : 'Due diligence requirements not met'
    };
  };

  const dueDiligence = checkDueDiligence();

  const handleDisenroll = () => {
    if (!reason.trim()) {
      alert('Please provide a reason for disenrollment');
      return;
    }

    if (confirm('Are you sure you want to disenroll this client? This action cannot be undone.')) {
      disenrollClient(client.id, reason);
      alert('Client has been disenrolled');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h4 className="font-semibold text-yellow-800 dark:text-yellow-400 mb-1">
              Disenrollment Process
            </h4>
            <p className="text-sm text-yellow-700 dark:text-yellow-500">
              Before disenrolling a client, ensure due diligence requirements are met:
              at least 4 contact attempts, using at least 2 different methods, over a minimum of 6 weeks.
            </p>
          </div>
        </div>
      </div>

      {/* Due Diligence Check */}
      <div className={`rounded-lg border p-4 ${
        dueDiligence.meetsRequirements
          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      }`}>
        <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
          Due Diligence Check
        </h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 dark:text-gray-300">Contact Attempts (minimum 4)</span>
            <span className={`font-medium ${dueDiligence.attemptCount >= 4 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {dueDiligence.attemptCount} {dueDiligence.attemptCount >= 4 ? '✓' : '✗'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-700 dark:text-gray-300">Different Methods (minimum 2)</span>
            <span className={`font-medium ${dueDiligence.methodCount >= 2 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {dueDiligence.methodCount} {dueDiligence.methodCount >= 2 ? '✓' : '✗'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-700 dark:text-gray-300">Time Span (minimum 6 weeks)</span>
            <span className={`font-medium ${dueDiligence.weeksSpan >= 6 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {dueDiligence.weeksSpan} weeks {dueDiligence.weeksSpan >= 6 ? '✓' : '✗'}
            </span>
          </div>
        </div>
        <div className={`mt-4 pt-4 border-t ${
          dueDiligence.meetsRequirements
            ? 'border-green-200 dark:border-green-800'
            : 'border-red-200 dark:border-red-800'
        }`}>
          <p className={`font-medium ${
            dueDiligence.meetsRequirements
              ? 'text-green-700 dark:text-green-400'
              : 'text-red-700 dark:text-red-400'
          }`}>
            {dueDiligence.message}
          </p>
        </div>
      </div>

      {/* Disenrollment Form */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Reason for Disenrollment
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter detailed reason for disenrollment..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        <button
          onClick={handleDisenroll}
          disabled={!dueDiligence.meetsRequirements}
          className="w-full px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {dueDiligence.meetsRequirements
            ? 'Disenroll Client'
            : 'Cannot Disenroll - Requirements Not Met'}
        </button>

        {!dueDiligence.meetsRequirements && (
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
            Please ensure due diligence requirements are met before disenrolling the client.
          </p>
        )}
      </div>
    </div>
  );
}
