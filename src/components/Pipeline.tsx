import React, { useState, useEffect } from 'react';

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

interface PipelineProps {
  tickets: Ticket[];
  onStatusChange: (ticketId: string, newStatus: Ticket['status']) => void;
  onTicketClick: (ticket: Ticket) => void;
}

const statusConfig = {
  NEU: {
    title: 'Neu',
    color: 'bg-blue-100 border-blue-300',
    textColor: 'text-blue-800'
  },
  QUALIFIZIERT: {
    title: 'Qualifiziert',
    color: 'bg-yellow-100 border-yellow-300',
    textColor: 'text-yellow-800'
  },
  TERMIN: {
    title: 'Termin',
    color: 'bg-green-100 border-green-300',
    textColor: 'text-green-800'
  },
  ANGEBOT: {
    title: 'Angebot',
    color: 'bg-purple-100 border-purple-300',
    textColor: 'text-purple-800'
  },
  ERLEDIGT: {
    title: 'Erledigt',
    color: 'bg-gray-100 border-gray-300',
    textColor: 'text-gray-800'
  }
};

const priorityConfig = {
  NIEDRIG: { color: 'bg-gray-500', label: 'Niedrig' },
  MITTEL: { color: 'bg-blue-500', label: 'Mittel' },
  HOCH: { color: 'bg-orange-500', label: 'Hoch' },
  DRINGEND: { color: 'bg-red-500', label: 'Dringend' }
};

const Pipeline: React.FC<PipelineProps> = ({ tickets, onStatusChange, onTicketClick }) => {
  const [localTickets, setLocalTickets] = useState<Ticket[]>(tickets);

  useEffect(() => {
    setLocalTickets(tickets);
  }, [tickets]);

  const handleStatusChange = (ticketId: string, newStatus: Ticket['status']) => {
    // Update local state immediately for better UX
    setLocalTickets(prevTickets =>
      prevTickets.map(ticket =>
        ticket.id === ticketId ? { ...ticket, status: newStatus } : ticket
      )
    );

    // Call the parent handler
    onStatusChange(ticketId, newStatus);
  };

  const getTicketsByStatus = (status: Ticket['status']) => {
    return localTickets.filter(ticket => ticket.status === status);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Handwerker Pipeline</h1>
        <p className="text-gray-600">Verwalten Sie Ihre Kundenanfragen effizient</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {Object.entries(statusConfig).map(([status, config]) => (
          <div key={status} className="flex flex-col">
            <div className={`p-4 rounded-t-lg border-2 ${config.color}`}>
              <h2 className={`font-semibold ${config.textColor}`}>
                {config.title}
              </h2>
              <span className={`text-sm ${config.textColor} opacity-75`}>
                {getTicketsByStatus(status as Ticket['status']).length} Tickets
              </span>
            </div>

            <div className="min-h-[400px] p-3 bg-white border-2 border-t-0 rounded-b-lg border-gray-200">
              {getTicketsByStatus(status as Ticket['status']).map((ticket) => (
                <div
                  key={ticket.id}
                  className="mb-3 p-4 bg-white border border-gray-200 rounded-lg shadow-sm cursor-pointer transition-all hover:shadow-md"
                  onClick={() => onTicketClick(ticket)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-gray-900 text-sm line-clamp-2">
                      {ticket.title}
                    </h3>
                    <div
                      className={`w-3 h-3 rounded-full ${priorityConfig[ticket.priority].color} flex-shrink-0 ml-2`}
                      title={priorityConfig[ticket.priority].label}
                    />
                  </div>

                  <p className="text-xs text-gray-600 mb-3 line-clamp-2">
                    {ticket.description}
                  </p>

                  <div className="space-y-1">
                    <div className="flex items-center text-xs text-gray-500">
                      <span className="font-medium">{ticket.customer.name}</span>
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <span>{ticket.customer.phone}</span>
                    </div>
                    {ticket.assignedUser && (
                      <div className="flex items-center text-xs text-gray-500">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {ticket.assignedUser.name}
                        </span>
                      </div>
                    )}
                    <div className="text-xs text-gray-400">
                      {formatDate(ticket.createdAt)}
                    </div>
                  </div>

                  {/* Status Change Buttons */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {Object.keys(statusConfig).map((otherStatus) => {
                      if (otherStatus !== status) {
                        return (
                          <button
                            key={otherStatus}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(ticket.id, otherStatus as Ticket['status']);
                            }}
                            className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                            title={`Zu ${statusConfig[otherStatus as keyof typeof statusConfig].title} verschieben`}
                          >
                            →
                          </button>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Pipeline;

