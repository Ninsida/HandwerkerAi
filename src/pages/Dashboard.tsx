import React, { useState, useEffect } from 'react';
import Pipeline from '../components/Pipeline';
import { useFeatureFlags } from '../hooks/useFeatureFlags';

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'NEU' | 'QUALIFIZIERT' | 'TERMIN' | 'ANGEBOT' | 'ERLEDIGT';
  priority: 'NIEDRIG' | 'MITTEL' | 'HOCH' | 'DRINGEND';
  customer: {
    name: string;
    phone: string;
  };
  assignedUser?: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface DashboardStats {
  totalTickets: number;
  newTickets: number;
  inProgressTickets: number;
  completedTickets: number;
  urgentTickets: number;
}

const Dashboard: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalTickets: 0,
    newTickets: 0,
    inProgressTickets: 0,
    completedTickets: 0,
    urgentTickets: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const { flags } = useFeatureFlags();

  // Fetch tickets from API
  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      const response = await fetch('/api/tickets', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch tickets');
      }

      const data = await response.json();
      setTickets(data.tickets || []);

      // Calculate stats
      const newStats = {
        totalTickets: data.tickets?.length || 0,
        newTickets: data.tickets?.filter((t: Ticket) => t.status === 'NEU').length || 0,
        inProgressTickets: data.tickets?.filter((t: Ticket) => 
          ['QUALIFIZIERT', 'TERMIN', 'ANGEBOT'].includes(t.status)
        ).length || 0,
        completedTickets: data.tickets?.filter((t: Ticket) => t.status === 'ERLEDIGT').length || 0,
        urgentTickets: data.tickets?.filter((t: Ticket) => 
          ['HOCH', 'DRINGEND'].includes(t.priority)
        ).length || 0
      };
      setStats(newStats);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Update ticket status
  const handleStatusChange = async (ticketId: string, newStatus: Ticket['status']) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/tickets/${ticketId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          status: newStatus,
          notes: `Status changed to ${newStatus}`
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update ticket status');
      }

      // Refresh tickets
      await fetchTickets();

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update ticket');
    }
  };

  // Handle ticket click
  const handleTicketClick = (ticket: Ticket) => {
    setSelectedTicket(ticket);
  };

  // Close ticket modal
  const closeTicketModal = () => {
    setSelectedTicket(null);
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchTickets}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Handwerker AI Dashboard</h1>
              <p className="text-gray-600">Verwalten Sie Ihre Kundenanfragen effizient</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={fetchTickets}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                Refresh
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  window.location.href = '/login';
                }}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Tickets</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalTickets}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Neue Tickets</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.newTickets}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">In Bearbeitung</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.inProgressTickets}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Abgeschlossen</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.completedTickets}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 15.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Dringend</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.urgentTickets}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Pipeline */}
        <Pipeline
          tickets={tickets}
          onStatusChange={handleStatusChange}
          onTicketClick={handleTicketClick}
        />
      </div>

      {/* Ticket Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-gray-900">{selectedTicket.title}</h2>
                <button
                  onClick={closeTicketModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Beschreibung</label>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded">{selectedTicket.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kunde</label>
                    <p className="text-gray-900">{selectedTicket.customer.name}</p>
                    <p className="text-gray-600 text-sm">{selectedTicket.customer.phone}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Priorität</label>
                    <span className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                      selectedTicket.priority === 'DRINGEND' ? 'bg-red-100 text-red-800' :
                      selectedTicket.priority === 'HOCH' ? 'bg-orange-100 text-orange-800' :
                      selectedTicket.priority === 'MITTEL' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedTicket.priority}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => {
                      const newStatus = e.target.value as Ticket['status'];
                      handleStatusChange(selectedTicket.id, newStatus);
                      setSelectedTicket({ ...selectedTicket, status: newStatus });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="NEU">Neu</option>
                    <option value="QUALIFIZIERT">Qualifiziert</option>
                    <option value="TERMIN">Termin</option>
                    <option value="ANGEBOT">Angebot</option>
                    <option value="ERLEDIGT">Erledigt</option>
                  </select>
                </div>

                {selectedTicket.assignedUser && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Zugewiesen an</label>
                    <p className="text-gray-900">{selectedTicket.assignedUser.name}</p>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={closeTicketModal}
                    className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
                  >
                    Schließen
                  </button>
                  {flags.AUTOMATIC_APPOINTMENT_SUGGESTIONS && selectedTicket.status === 'QUALIFIZIERT' && (
                    <button className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
                      Termin vorschlagen
                    </button>
                  )}
                  {flags.PDF_OFFER_GENERATION && selectedTicket.status === 'TERMIN' && (
                    <button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
                      Angebot erstellen
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
