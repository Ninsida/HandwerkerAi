import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getAllTickets, findTicketById, updateTicketStatus, mockTickets } from '../data/mockData';

const router = Router();

// Ticket filters schema
const TicketFiltersSchema = z.object({
  status: z.enum(['NEU', 'QUALIFIZIERT', 'TERMIN', 'ANGEBOT', 'ERLEDIGT']).optional(),
  priority: z.enum(['NIEDRIG', 'MITTEL', 'HOCH', 'DRINGEND']).optional(),
  assignedTo: z.string().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  search: z.string().optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20')
});

// Update ticket schema
const UpdateTicketSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['NEU', 'QUALIFIZIERT', 'TERMIN', 'ANGEBOT', 'ERLEDIGT']).optional(),
  priority: z.enum(['NIEDRIG', 'MITTEL', 'HOCH', 'DRINGEND']).optional(),
  category: z.string().optional(),
  assignedUserId: z.string().optional(),
  estimatedDuration: z.number().int().positive().optional()
});

/**
 * GET /api/tickets
 * Get all tickets with filtering and pagination
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Parse and validate query parameters
    const filters = TicketFiltersSchema.parse(req.query);
    
    // Get all tickets
    let tickets = getAllTickets();

    // Apply filters
    if (filters.status) {
      tickets = tickets.filter(ticket => ticket.status === filters.status);
    }

    if (filters.priority) {
      tickets = tickets.filter(ticket => ticket.priority === filters.priority);
    }

    if (filters.assignedTo) {
      tickets = tickets.filter(ticket => ticket.assignedUser?.id === filters.assignedTo);
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      tickets = tickets.filter(ticket => 
        ticket.title.toLowerCase().includes(searchLower) ||
        ticket.description.toLowerCase().includes(searchLower) ||
        ticket.customer.name.toLowerCase().includes(searchLower)
      );
    }

    // Calculate pagination
    const skip = (filters.page - 1) * filters.limit;
    const take = filters.limit;
    const total = tickets.length;
    const paginatedTickets = tickets.slice(skip, skip + take);

    res.status(200).json({
      success: true,
      tickets: paginatedTickets,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        pages: Math.ceil(total / filters.limit)
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      });
    }

    console.error('Get tickets error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch tickets'
    });
  }
});

/**
 * GET /api/tickets/:id
 * Get a specific ticket
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.id;

    const ticket = findTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    res.status(200).json({
      success: true,
      ticket
    });

  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch ticket'
    });
  }
});

/**
 * PUT /api/tickets/:id
 * Update a ticket
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.id;
    
    // Validate request body
    const updateData = UpdateTicketSchema.parse(req.body);

    // Find ticket
    const ticket = findTicketById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    // Update ticket properties
    Object.assign(ticket, updateData);
    ticket.updatedAt = new Date().toISOString();

    res.status(200).json({
      success: true,
      ticket
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      });
    }

    console.error('Update ticket error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update ticket'
    });
  }
});

/**
 * PUT /api/tickets/:id/status
 * Update ticket status
 */
router.put('/:id/status', async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.id;
    const { status, notes } = req.body;

    if (!status || !['NEU', 'QUALIFIZIERT', 'TERMIN', 'ANGEBOT', 'ERLEDIGT'].includes(status)) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid status value'
      });
    }

    // Update ticket status
    const updatedTicket = updateTicketStatus(ticketId, status);

    if (!updatedTicket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    res.status(200).json({
      success: true,
      ticket: updatedTicket
    });

  } catch (error) {
    console.error('Update ticket status error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update ticket status'
    });
  }
});

export default router;




