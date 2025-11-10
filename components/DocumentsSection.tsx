import React, { useState } from 'react';
import type { Document } from '../types';

interface DocumentsSectionProps {
  clientId: string;
  getClientDocuments: (clientId: string) => Document[];
  addDocument: (doc: any) => string;
}

export default function DocumentsSection({ clientId, getClientDocuments, addDocument }: DocumentsSectionProps) {
  const documents = getClientDocuments(clientId);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    // Simulate upload
    setTimeout(() => {
      Array.from(files).forEach(file => {
        addDocument({
          clientId,
          name: file.name,
          type: file.type,
          uploadedBy: 'Jessica Martinez',
          size: file.size
        });
      });
      setUploading(false);
    }, 1000);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Documents</h3>
        <label className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors cursor-pointer">
          {uploading ? 'Uploading...' : '+ Upload Document'}
          <input
            type="file"
            multiple
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {documents.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No documents uploaded yet
        </p>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <div className="text-2xl">📄</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 dark:text-white truncate">
                      {doc.name}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatFileSize(doc.size)} • Uploaded by {doc.uploadedBy} on {doc.uploadDate}
                    </p>
                  </div>
                </div>
                <button className="ml-4 px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600">
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
