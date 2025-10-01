import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { mockTickets, mockUsers, findTicketById, updateTicketStatus } from '../data/mockData';

const router = Router();

// Appointment suggestion schema
const AppointmentSuggestionSchema = z.object({
  ticketId: z.string(),
  duration: z.number().int().min(30).max(480), // 30 minutes to 8 hours
  preferredDate: z.string().datetime().optional(),
  address: z.string().optional()
});

// Appointment confirmation schema
const AppointmentConfirmationSchema = z.object({
  appointmentId: z.string(),
  notes: z.string().optional()
});

/**
 * POST /api/appointment/suggest
 * Suggest available appointment slots
 */
router.post('/suggest', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const suggestionData = AppointmentSuggestionSchema.parse(req.body);
    
    // Get organization ID from context (TODO: implement proper auth)
    const orgId = 'default-org';
    
    // Fetch ticket
    const ticket = findTicketById(suggestionData.ticketId);

    if (!ticket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    // Get available handwerkers for this ticket
    const availableHandwerkers = mockUsers.filter(user => 
      user.role === 'HANDWERKER' && user.orgId === orgId
    );

    if (availableHandwerkers.length === 0) {
      return res.status(400).json({
        error: 'NO_AVAILABLE_HANDWERKERS',
        message: 'No available handwerkers found'
      });
    }

    // Generate appointment suggestions (mock implementation)
    const suggestions = generateAppointmentSuggestions(
      suggestionData,
      availableHandwerkers
    );

    res.status(200).json({
      success: true,
      suggestions: suggestions,
      message: 'Appointment suggestions generated'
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

    console.error('Appointment suggestion error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to generate appointment suggestions'
    });
  }
});

/**
 * POST /api/appointment/confirm
 * Confirm an appointment
 */
router.post('/confirm', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const confirmationData = AppointmentConfirmationSchema.parse(req.body);
    
    // Get organization ID from context (TODO: implement proper auth)
    const orgId = 'default-org';
    
    // Mock appointment confirmation
    const appointmentId = confirmationData.appointmentId;
    const notes = confirmationData.notes || 'Appointment confirmed';

    // Find the ticket and update its status
    const ticketId = appointmentId.split('-')[1]; // Extract ticket ID from appointment ID
    const ticket = findTicketById(ticketId);
    
    if (!ticket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Appointment not found'
      });
    }

    // Update ticket status to TERMIN
    updateTicketStatus(ticketId, 'TERMIN');

    // Mock appointment data
    const appointment = {
      id: appointmentId,
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // In 2 days
      duration: 120, // 2 hours
      status: 'BESTAETIGT',
      handwerker: {
        id: mockUsers[1].id,
        name: mockUsers[1].name,
        phone: mockUsers[1].phone
      },
      customer: {
        name: ticket.customer.name,
        phone: ticket.customer.phone
      }
    };

    res.status(200).json({
      success: true,
      appointment: appointment,
      message: 'Appointment confirmed successfully'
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

    console.error('Appointment confirmation error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to confirm appointment'
    });
  }
});

/**
 * Generate appointment suggestions based on availability (mock implementation)
 */
function generateAppointmentSuggestions(
  suggestionData: z.infer<typeof AppointmentSuggestionSchema>,
  handwerkers: any[]
): any[] {
  const suggestions = [];
  const startDate = suggestionData.preferredDate 
    ? new Date(suggestionData.preferredDate)
    : new Date();
  
  // Start from next business day if no preferred date
  if (!suggestionData.preferredDate) {
    startDate.setDate(startDate.getDate() + 1);
    // Skip weekends
    while (startDate.getDay() === 0 || startDate.getDay() === 6) {
      startDate.setDate(startDate.getDate() + 1);
    }
  }

  // Generate 3 suggestions for the next 3 business days
  for (let day = 0; day < 3; day++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + day);
    
    // Skip weekends
    if (currentDate.getDay() === 0 || currentDate.getDay() === 6) {
      continue;
    }

    // Generate time slots for each handwerker
    for (const handwerker of handwerkers.slice(0, 2)) { // Limit to 2 handwerkers
      // Generate 2 time slots per handwerker per day
      for (let slot = 0; slot < 2; slot++) {
        const slotStart = new Date(currentDate);
        slotStart.setHours(9 + slot * 4, 0, 0, 0); // 9 AM and 1 PM
        
        suggestions.push({
          id: `appointment-${suggestionData.ticketId}-${day}-${slot}`,
          scheduledAt: slotStart.toISOString(),
          duration: suggestionData.duration,
          handwerker: {
            id: handwerker.id,
            name: handwerker.name,
            specialties: handwerker.specialties
          }
        });
      }
    }
  }

  // Sort by date and limit to 6 suggestions
  return suggestions
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 6);
}

export default router;



