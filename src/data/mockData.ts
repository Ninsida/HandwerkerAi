// Mock data for development without database
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  orgId: string;
  phone?: string;
  specialties: string[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  orgId: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'NEU' | 'QUALIFIZIERT' | 'TERMIN' | 'ANGEBOT' | 'ERLEDIGT';
  priority: 'NIEDRIG' | 'MITTEL' | 'HOCH' | 'DRINGEND';
  customer: Customer;
  assignedUser?: User;
  createdAt: string;
  updatedAt: string;
}

// Mock users
export const mockUsers: User[] = [
  {
    id: 'user-1',
    email: 'admin@handwerker-ai.com',
    name: 'Admin User',
    role: 'ADMIN',
    orgId: 'default-org',
    phone: '+49 123 456789',
    specialties: ['Allgemein', 'Management']
  },
  {
    id: 'user-2',
    email: 'hans@handwerker-ai.com',
    name: 'Hans Handwerker',
    role: 'HANDWERKER',
    orgId: 'default-org',
    phone: '+49 123 456790',
    specialties: ['Heizung', 'Sanitär']
  },
  {
    id: 'user-3',
    email: 'dispatcher@handwerker-ai.com',
    name: 'Maria Dispatcher',
    role: 'DISPATCHER',
    orgId: 'default-org',
    phone: '+49 123 456791',
    specialties: ['Koordination', 'Terminplanung']
  }
];

// Mock customers
export const mockCustomers: Customer[] = [
  {
    id: 'customer-1',
    name: 'Max Mustermann',
    phone: '+49123456789',
    email: 'max.mustermann@example.com',
    address: 'Musterstraße 123, 12345 Musterstadt',
    orgId: 'default-org'
  },
  {
    id: 'customer-2',
    name: 'Anna Schmidt',
    phone: '+49987654321',
    email: 'anna.schmidt@example.com',
    address: 'Beispielweg 456, 54321 Beispielstadt',
    orgId: 'default-org'
  }
];

// Mock tickets
export const mockTickets: Ticket[] = [
  {
    id: 'ticket-1',
    title: 'Heizungsreparatur benötigt',
    description: 'Die Heizung funktioniert nicht mehr richtig. Es kommt nur kaltes Wasser aus den Heizkörpern.',
    status: 'NEU',
    priority: 'HOCH',
    customer: mockCustomers[0],
    assignedUser: mockUsers[1],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'ticket-2',
    title: 'Wasserschaden in der Küche',
    description: 'Es ist Wasser unter der Spüle ausgetreten. Können Sie schnell vorbeikommen?',
    status: 'QUALIFIZIERT',
    priority: 'DRINGEND',
    customer: mockCustomers[1],
    assignedUser: mockUsers[1],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'ticket-3',
    title: 'Elektrische Installation',
    description: 'Neue Steckdosen in der Küche installieren',
    status: 'TERMIN',
    priority: 'MITTEL',
    customer: mockCustomers[0],
    assignedUser: mockUsers[1],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'ticket-4',
    title: 'Malarbeiten im Wohnzimmer',
    description: 'Wände streichen und Tapezieren im Wohnzimmer',
    status: 'ANGEBOT',
    priority: 'NIEDRIG',
    customer: mockCustomers[1],
    assignedUser: mockUsers[1],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'ticket-5',
    title: 'Dachreparatur',
    description: 'Undichte Stelle am Dach reparieren',
    status: 'ERLEDIGT',
    priority: 'HOCH',
    customer: mockCustomers[0],
    assignedUser: mockUsers[1],
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Helper functions
export function findUserByEmail(email: string): User | undefined {
  return mockUsers.find(user => user.email === email);
}

export function findUserById(id: string): User | undefined {
  return mockUsers.find(user => user.id === id);
}

export function findCustomerById(id: string): Customer | undefined {
  return mockCustomers.find(customer => customer.id === id);
}

export function findTicketById(id: string): Ticket | undefined {
  return mockTickets.find(ticket => ticket.id === id);
}

export function updateTicketStatus(ticketId: string, status: Ticket['status']): Ticket | undefined {
  const ticket = findTicketById(ticketId);
  if (ticket) {
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
  }
  return ticket;
}

export function getAllTickets(): Ticket[] {
  return mockTickets;
}




