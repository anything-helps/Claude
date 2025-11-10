import React, { useState } from 'react';
import type { Client } from '../types';
import { ClientStatus } from '../types';
import ClientEnrollmentForm from './ClientEnrollmentForm';

interface ClientListProps {
  clients: Client[];
  selectedClientId?: string;
  onSelectClient: (clientId: string) => void;
  onEnrollClient: (client: any) => void;
}

export default function ClientList({ clients, selectedClientId, onSelectClient, onEnrollClient }: ClientListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showEnrollmentForm, setShowEnrollmentForm] = useState(false);

  const filteredClients = React.useMemo(() => {
    return clients.filter(client => {
      const matchesSearch =
        client.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.lastName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'all' || client.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, searchQuery, statusFilter]);

  const getStatusBadgeColor = (status: ClientStatus) => {
    switch (status) {
      case ClientStatus.Active:
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case ClientStatus.Onboarding:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case ClientStatus.Inactive:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400';
      case ClientStatus.Exited:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case ClientStatus.Disenrolled:
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const handleEnroll = (clientData: any) => {
    onEnrollClient(clientData);
    setShowEnrollmentForm(false);
  };

  return (
    <>
      <div className="flex flex-col h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Clients
            </h2>
            <button
              onClick={() => setShowEnrollmentForm(true)}
              className="px-3 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
            >
              + Enroll
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <svg
              className="absolute left-3 top-2.5 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value={ClientStatus.Active}>Active</option>
            <option value={ClientStatus.Onboarding}>Onboarding</option>
            <option value={ClientStatus.Inactive}>Inactive</option>
            <option value={ClientStatus.Exited}>Exited</option>
            <option value={ClientStatus.Disenrolled}>Disenrolled</option>
          </select>
        </div>

        {/* Client List */}
        <div className="flex-1 overflow-y-auto">
          {filteredClients.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No clients found
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredClients.map((client) => (
                <button
                  key={client.id}
                  onClick={() => onSelectClient(client.id)}
                  className={`
                    w-full p-4 text-left transition-colors
                    ${selectedClientId === client.id
                      ? 'bg-primary-50 dark:bg-primary-900/20 border-l-4 border-primary-500'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    }
                  `}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 dark:text-white truncate">
                        {client.firstName} {client.lastName}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        DOB: {client.dateOfBirth}
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(client.status)}`}>
                          {client.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        Updated: {client.lastUpdated}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Enrollment Form Modal */}
      {showEnrollmentForm && (
        <ClientEnrollmentForm
          onClose={() => setShowEnrollmentForm(false)}
          onEnroll={handleEnroll}
        />
      )}
    </>
  );
}
