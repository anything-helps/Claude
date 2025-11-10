import React from 'react';
import type { Client } from '../types';
import { ClientStatus } from '../types';

interface DashboardViewProps {
  clients: Client[];
  onNavigateToClients: (filter?: string) => void;
  onSelectClient: (clientId: string) => void;
}

export default function DashboardView({ clients, onNavigateToClients, onSelectClient }: DashboardViewProps) {
  const stats = React.useMemo(() => {
    const totalClients = clients.length;
    const activeClients = clients.filter(c => c.status === ClientStatus.Active).length;
    const onboarding = clients.filter(c => c.status === ClientStatus.Onboarding).length;

    // Potential ETRs: clients with high unit usage
    const potentialETRs = 2; // Mock value for now

    const inactiveClients = clients.filter(c => c.status === ClientStatus.Inactive).length;

    return [
      {
        label: 'Total Clients',
        value: totalClients,
        icon: '👥',
        color: 'bg-blue-500',
        filter: 'all'
      },
      {
        label: 'Active',
        value: activeClients,
        icon: '✅',
        color: 'bg-green-500',
        filter: 'active'
      },
      {
        label: 'Onboarding',
        value: onboarding,
        icon: '🔄',
        color: 'bg-yellow-500',
        filter: 'onboarding'
      },
      {
        label: 'Potential ETRs',
        value: potentialETRs,
        icon: '⚠️',
        color: 'bg-orange-500',
        filter: 'etr'
      }
    ];
  }, [clients]);

  // Get 5 most recently updated clients
  const recentClients = React.useMemo(() => {
    return [...clients]
      .sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime())
      .slice(0, 5);
  }, [clients]);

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
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back, Jessica
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Here's an overview of your caseload
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => onNavigateToClients(stat.filter)}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow text-left"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.label}
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stat.value}
                </p>
              </div>
              <div className={`${stat.color} rounded-full p-3 text-white text-2xl`}>
                {stat.icon}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Recently Updated Clients
          </h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {recentClients.map((client) => (
            <div
              key={client.id}
              className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h4 className="text-base font-medium text-gray-900 dark:text-white">
                      {client.firstName} {client.lastName}
                    </h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(client.status)}`}>
                      {client.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Last updated: {client.lastUpdated}
                  </p>
                  {client.tags && client.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {client.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 text-xs rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => onSelectClient(client.id)}
                  className="ml-4 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigateToClients()}
          className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow text-left group"
        >
          <div className="flex items-center space-x-4">
            <div className="bg-primary-100 dark:bg-primary-900/30 rounded-full p-3 text-primary-600 dark:text-primary-400 text-2xl">
              👥
            </div>
            <div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400">
                Manage Clients
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                View and update client information
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigateToClients('new')}
          className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow text-left group"
        >
          <div className="flex items-center space-x-4">
            <div className="bg-green-100 dark:bg-green-900/30 rounded-full p-3 text-green-600 dark:text-green-400 text-2xl">
              ➕
            </div>
            <div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-green-400">
                Enroll New Client
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Start the enrollment process
              </p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
