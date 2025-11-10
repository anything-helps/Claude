import React, { useState } from 'react';
import type { ContactLog } from '../types';
import { ContactMethod, ContactOutcome } from '../types';

interface ContactLogSectionProps {
  clientId: string;
  caseManager: string;
  getClientContactLogs: (clientId: string) => ContactLog[];
  addContactLog: (log: any) => string;
}

export default function ContactLogSection({ clientId, caseManager, getClientContactLogs, addContactLog }: ContactLogSectionProps) {
  const contactLogs = getClientContactLogs(clientId);
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    addContactLog({
      clientId,
      method: formData.get('method') as ContactMethod,
      outcome: formData.get('outcome') as ContactOutcome,
      notes: formData.get('notes') as string,
      attemptedBy: caseManager
    });

    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Contact Log</h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          + Log Contact
        </button>
      </div>

      {/* Contact Logs List */}
      {contactLogs.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No contact attempts logged
        </p>
      ) : (
        <div className="space-y-3">
          {contactLogs.map((log) => (
            <div
              key={log.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">{log.method}</span>
                  <span className="text-gray-500 dark:text-gray-400 text-sm ml-2">{log.date}</span>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  log.outcome === ContactOutcome.Successful
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                    : log.outcome === ContactOutcome.NoAnswer || log.outcome === ContactOutcome.LeftMessage
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                    : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
                }`}>
                  {log.outcome}
                </span>
              </div>
              {log.notes && (
                <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{log.notes}</p>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                By {log.attemptedBy}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Add Contact Log Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Log Contact Attempt</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Method</label>
                <select name="method" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                  {Object.values(ContactMethod).map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Outcome</label>
                <select name="outcome" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                  {Object.values(ContactOutcome).map(outcome => (
                    <option key={outcome} value={outcome}>{outcome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea name="notes" rows={3} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"></textarea>
              </div>
              <div className="flex space-x-2">
                <button type="submit" className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">Log</button>
                <button type="button" onClick={() => setShowAddForm(false)} className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
