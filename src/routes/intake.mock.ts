import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { mockCustomers, mockTickets, mockUsers } from '../data/mockData';

const router = Router();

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
    const orgId = 'default-org';
    
    // Find or create customer (mock implementation)
    let customer = mockCustomers.find(c => c.phone === intakeData.customer.phone);
    
    if (!customer) {
      // Create new customer
      const newCustomer = {
        id: `customer-${Date.now()}`,
        name: intakeData.customer.name,
        phone: intakeData.customer.phone,
        email: intakeData.customer.email,
        address: intakeData.customer.address,
        orgId: orgId
      };
      mockCustomers.push(newCustomer);
      customer = newCustomer;
    } else {
      // Update customer information if provided
      customer.name = intakeData.customer.name;
      if (intakeData.customer.email) customer.email = intakeData.customer.email;
      if (intakeData.customer.address) customer.address = intakeData.customer.address;
    }

    // Map urgency to priority
    const priorityMap = {
      'low': 'NIEDRIG',
      'medium': 'MITTEL', 
      'high': 'HOCH',
      'urgent': 'DRINGEND'
    } as const;

    // Create ticket (mock implementation)
    const newTicket = {
      id: `ticket-${Date.now()}`,
      title: intakeData.request.title,
      description: intakeData.request.description,
      status: 'NEU' as const,
      priority: priorityMap[intakeData.request.urgency],
      customer: customer,
      assignedUser: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    mockTickets.push(newTicket);

    res.status(201).json({
      success: true,
      ticket: {
        id: newTicket.id,
        title: newTicket.title,
        status: newTicket.status,
        priority: newTicket.priority,
        customer: {
          name: customer.name,
          phone: customer.phone
        },
        createdAt: newTicket.createdAt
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



