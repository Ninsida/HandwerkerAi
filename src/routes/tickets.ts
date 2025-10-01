import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Ticket filters schema
const TicketFiltersSchema = z.object({
  status: z.enum(['NEU', 'QUALIFIZIERT', 'TERMIN', 'ANGEBOT', 'ERLEDIGT']).optional(),
  priority: z.enum(['NIEDRIG', 'MITTEL', 'HOCH', 'DRINGEND']).optional(),
  assignedTo: z.string().uuid().optional(),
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
  assignedUserId: z.string().uuid().optional(),
  estimatedDuration: z.number().int().positive().optional()
});

/**
 * GET /api/tickets
 * Get all tickets with filtering and pagination
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Get organization ID from context (TODO: implement proper auth)
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Parse and validate query parameters
    const filters = TicketFiltersSchema.parse(req.query);
    
    // Build where clause
    const where: any = {
      orgId: orgId
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.assignedTo) {
      where.assignedUserId = filters.assignedTo;
    }

    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {};
      if (filters.dateFrom) {
        where.createdAt.gte = new Date(filters.dateFrom);
      }
      if (filters.dateTo) {
        where.createdAt.lte = new Date(filters.dateTo);
      }
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { customer: { name: { contains: filters.search, mode: 'insensitive' } } }
      ];
    }

    // Calculate pagination
    const skip = (filters.page - 1) * filters.limit;
    const take = filters.limit;

    // Fetch tickets
    const [tickets, total] = await Promise.all([
      prisma.ticket.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              address: true
            }
          },
          assignedUser: {
            select: {
              id: true,
              name: true,
              phone: true,
              specialties: true
            }
          }
        }
      }),
      prisma.ticket.count({ where })
    ]);

    res.status(200).json({
      success: true,
      tickets,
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
    const orgId = 'default-org'; // TODO: Get from JWT token or session

    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        orgId: orgId
      },
      include: {
        customer: true,
        assignedUser: true,
        appointments: {
          orderBy: { scheduledAt: 'desc' }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        offers: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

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
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Validate request body
    const updateData = UpdateTicketSchema.parse(req.body);

    // Check if ticket exists
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        orgId: orgId
      }
    });

    if (!existingTicket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    // Update ticket
    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: updateData,
      include: {
        customer: true,
        assignedUser: true
      }
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        orgId: orgId,
        userId: 'current-user-id', // TODO: Get from JWT token
        entityType: 'Ticket',
        entityId: ticketId,
        action: 'UPDATE',
        oldValues: existingTicket,
        newValues: updatedTicket,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.status(200).json({
      success: true,
      ticket: updatedTicket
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
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    const { status, notes } = req.body;

    if (!status || !['NEU', 'QUALIFIZIERT', 'TERMIN', 'ANGEBOT', 'ERLEDIGT'].includes(status)) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid status value'
      });
    }

    // Check if ticket exists
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        orgId: orgId
      }
    });

    if (!existingTicket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    // Update ticket status
    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status }
    });

    // Create status change message
    if (notes) {
      await prisma.message.create({
        data: {
          ticketId: ticketId,
          customerId: existingTicket.customerId,
          content: `Status geändert zu ${status}: ${notes}`,
          type: 'OUTBOUND',
          channel: 'SYSTEM',
          status: 'SENT'
        }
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






