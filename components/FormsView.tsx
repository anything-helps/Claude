import React, { useState } from 'react';

export default function FormsView() {
  const [selectedForm, setSelectedForm] = useState<string | null>(null);

  const forms = [
    {
      id: 'roi',
      title: 'Release of Information',
      description: 'Authorization for disclosure of protected health information',
      icon: '📄'
    },
    {
      id: 'provider-change',
      title: 'Provider Change Request',
      description: 'Request to change primary care provider or specialist',
      icon: '👨‍⚕️'
    },
    {
      id: 'medication-consent',
      title: 'Medication Consent',
      description: 'Consent for medication administration and management',
      icon: '💊'
    },
    {
      id: 'housing-app',
      title: 'Housing Application',
      description: 'Standard housing application form',
      icon: '🏠'
    },
    {
      id: 'benefits-screening',
      title: 'Benefits Screening',
      description: 'Screening for public benefits eligibility',
      icon: '💰'
    },
    {
      id: 'grievance',
      title: 'Grievance Form',
      description: 'Submit a complaint or grievance',
      icon: '📝'
    }
  ];

  const handleFormClick = (formId: string) => {
    setSelectedForm(formId);
  };

  const handleCloseForm = () => {
    setSelectedForm(null);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Forms Library
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Interactive form wizards for common documentation needs
        </p>
      </div>

      {/* Forms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {forms.map((form) => (
          <button
            key={form.id}
            onClick={() => handleFormClick(form.id)}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow text-left group"
          >
            <div className="flex items-start space-x-4">
              <div className="text-4xl">{form.icon}</div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400">
                  {form.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {form.description}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Form Modal (Mock) */}
      {selectedForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {forms.find(f => f.id === selectedForm)?.title}
              </h3>
              <button
                onClick={handleCloseForm}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-800 dark:text-blue-400">
                ℹ️ This is a placeholder for the interactive form wizard. In a full implementation,
                this would contain the complete form with validation and step-by-step guidance.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Example Field 1
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  placeholder="Enter information..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Example Field 2
                </label>
                <textarea
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  placeholder="Enter details..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={handleCloseForm}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert('Form submitted successfully! (Mock)');
                  handleCloseForm();
                }}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
