import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Web widget intake schema
const IntakeSchema = z.object({
  customer: z.object({
    name: z.string().min(1, 'Name is required'),
    phone: z.string().min(1, 'Phone is required'),
    email: z.string().email().optional(),
    address: z.string().optional()
  }),
  request: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().min(1, 'Description is required'),
    category: z.string().optional(),
    urgency: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    preferredDate: z.string().datetime().optional()
  })
});

/**
 * POST /api/intake
 * Web widget endpoint for customer requests
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const intakeData = IntakeSchema.parse(req.body);
    
    // Get organization ID from context (TODO: implement proper auth)
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Find or create customer
    let customer = await prisma.customer.findFirst({
      where: {
        phone: intakeData.customer.phone,
        orgId: orgId
      }
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          orgId: orgId,
          name: intakeData.customer.name,
          phone: intakeData.customer.phone,
          email: intakeData.customer.email,
          address: intakeData.customer.address
        }
      });
    } else {
      // Update customer information if provided
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          name: intakeData.customer.name,
          email: intakeData.customer.email || customer.email,
          address: intakeData.customer.address || customer.address
        }
      });
    }

    // Map urgency to priority
    const priorityMap = {
      'low': 'NIEDRIG',
      'medium': 'MITTEL', 
      'high': 'HOCH',
      'urgent': 'DRINGEND'
    } as const;

    // Create ticket
    const ticket = await prisma.ticket.create({
      data: {
        orgId: orgId,
        customerId: customer.id,
        title: intakeData.request.title,
        description: intakeData.request.description,
        category: intakeData.request.category,
        priority: priorityMap[intakeData.request.urgency],
        source: 'WEB',
        status: 'NEU'
      },
      include: {
        customer: true
      }
    });

    // Create initial message record
    await prisma.message.create({
      data: {
        ticketId: ticket.id,
        customerId: customer.id,
        content: `Neue Anfrage über Web-Widget: ${intakeData.request.description}`,
        type: 'INBOUND',
        channel: 'WEB',
        status: 'DELIVERED'
      }
    });

    // TODO: Send notification to dispatchers/handwerkers
    // TODO: Send confirmation email/SMS to customer

    res.status(201).json({
      success: true,
      ticket: {
        id: ticket.id,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        customer: {
          name: customer.name,
          phone: customer.phone
        },
        createdAt: ticket.createdAt
      },
      message: 'Request submitted successfully'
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

    console.error('Intake error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to process request'
    });
  }
});

export default router;

