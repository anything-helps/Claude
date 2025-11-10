import React, { useState } from 'react';
import type { ClientFCSAssessment } from '../types';

interface FcsAssessmentsSectionProps {
  clientId: string;
  getClientAssessments: (clientId: string) => ClientFCSAssessment[];
  addAssessment: (assessment: Omit<ClientFCSAssessment, 'id'>) => string;
  updateAssessment: (id: string, updates: Partial<ClientFCSAssessment>) => void;
}

export default function FcsAssessmentsSection({ clientId, getClientAssessments, addAssessment, updateAssessment }: FcsAssessmentsSectionProps) {
  const assessments = getClientAssessments(clientId);
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAddAssessment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    addAssessment({
      clientId,
      assessmentDate: formData.get('assessmentDate') as string,
      authorizationStart: formData.get('authorizationStart') as string,
      authorizationEnd: formData.get('authorizationEnd') as string,
      authorizedUnits: Number(formData.get('authorizedUnits')),
      usedUnits: 0,
      assessmentType: formData.get('assessmentType') as any,
      completedBy: formData.get('completedBy') as string,
      notes: formData.get('notes') as string || undefined
    });

    setShowAddForm(false);
  };

  const updateUsedUnits = (id: string, units: number) => {
    updateAssessment(id, { usedUnits: units });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">FCS Assessments</h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          + Add Assessment
        </button>
      </div>

      {/* Assessments Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-900/50">
            <tr>
              <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">Date</th>
              <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">Type</th>
              <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">Authorization Period</th>
              <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">Units</th>
              <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">Progress</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {assessments.map((assessment) => {
              const percentUsed = (assessment.usedUnits / assessment.authorizedUnits) * 100;
              return (
                <tr key={assessment.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                  <td className="px-4 py-3 text-gray-900 dark:text-white">{assessment.assessmentDate}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded text-xs">
                      {assessment.assessmentType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-900 dark:text-white">
                    {assessment.authorizationStart} to {assessment.authorizationEnd}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={assessment.usedUnits}
                      onChange={(e) => updateUsedUnits(assessment.id, Number(e.target.value))}
                      className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                    <span className="text-gray-600 dark:text-gray-400 ml-1">/ {assessment.authorizedUnits}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${percentUsed > 90 ? 'bg-red-500' : percentUsed > 75 ? 'bg-yellow-500' : 'bg-green-500'}`}
                          style={{ width: `${Math.min(percentUsed, 100)}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-600 dark:text-gray-400 w-12">
                        {Math.round(percentUsed)}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Assessment Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add New Assessment</h3>
            <form onSubmit={handleAddAssessment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assessment Date</label>
                <input type="date" name="assessmentDate" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assessment Type</label>
                <select name="assessmentType" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                  <option value="Initial">Initial</option>
                  <option value="Reassessment">Reassessment</option>
                  <option value="Annual">Annual</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Authorization Start</label>
                  <input type="date" name="authorizationStart" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Authorization End</label>
                  <input type="date" name="authorizationEnd" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Authorized Units</label>
                <input type="number" name="authorizedUnits" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Completed By</label>
                <input type="text" name="completedBy" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea name="notes" rows={2} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"></textarea>
              </div>
              <div className="flex space-x-2">
                <button type="submit" className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">Add</button>
                <button type="button" onClick={() => setShowAddForm(false)} className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
