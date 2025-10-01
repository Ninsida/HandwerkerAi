import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Appointment suggestion schema
const AppointmentSuggestionSchema = z.object({
  ticketId: z.string().uuid(),
  duration: z.number().int().min(30).max(480), // 30 minutes to 8 hours
  preferredDate: z.string().datetime().optional(),
  address: z.string().optional()
});

// Appointment confirmation schema
const AppointmentConfirmationSchema = z.object({
  appointmentId: z.string().uuid(),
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
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Fetch ticket
    const ticket = await prisma.ticket.findFirst({
      where: {
        id: suggestionData.ticketId,
        orgId: orgId
      },
      include: {
        customer: true,
        assignedUser: true
      }
    });

    if (!ticket) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Ticket not found'
      });
    }

    // Get available handwerkers for this ticket
    const availableHandwerkers = await prisma.user.findMany({
      where: {
        orgId: orgId,
        role: 'HANDWERKER',
        isActive: true,
        // TODO: Filter by specialties matching ticket category
      }
    });

    if (availableHandwerkers.length === 0) {
      return res.status(400).json({
        error: 'NO_AVAILABLE_HANDWERKERS',
        message: 'No available handwerkers found'
      });
    }

    // Generate appointment suggestions
    const suggestions = await generateAppointmentSuggestions(
      suggestionData,
      availableHandwerkers,
      orgId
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
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Fetch appointment
    const appointment = await prisma.appointment.findFirst({
      where: {
        id: confirmationData.appointmentId,
        ticket: {
          orgId: orgId
        }
      },
      include: {
        ticket: {
          include: {
            customer: true
          }
        },
        user: true
      }
    });

    if (!appointment) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Appointment not found'
      });
    }

    // Update appointment status
    const updatedAppointment = await prisma.appointment.update({
      where: { id: confirmationData.appointmentId },
      data: {
        status: 'BESTAETIGT',
        notes: confirmationData.notes
      },
      include: {
        ticket: {
          include: {
            customer: true
          }
        },
        user: true
      }
    });

    // Update ticket status
    await prisma.ticket.update({
      where: { id: appointment.ticketId },
      data: { status: 'TERMIN' }
    });

    // Create confirmation message
    await prisma.message.create({
      data: {
        ticketId: appointment.ticketId,
        customerId: appointment.ticket.customerId,
        content: `Termin bestätigt für ${new Date(appointment.scheduledAt).toLocaleString('de-DE')} mit ${appointment.user.name}`,
        type: 'OUTBOUND',
        channel: 'WHATSAPP',
        status: 'SENT'
      }
    });

    // TODO: Send confirmation message to customer via WhatsApp
    // TODO: Add to calendar (Google Calendar, Outlook integration)
    // TODO: Send reminder notifications

    res.status(200).json({
      success: true,
      appointment: {
        id: updatedAppointment.id,
        scheduledAt: updatedAppointment.scheduledAt,
        duration: updatedAppointment.duration,
        status: updatedAppointment.status,
        handwerker: {
          id: updatedAppointment.user.id,
          name: updatedAppointment.user.name,
          phone: updatedAppointment.user.phone
        },
        customer: {
          name: updatedAppointment.ticket.customer.name,
          phone: updatedAppointment.ticket.customer.phone
        }
      },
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
 * Generate appointment suggestions based on availability
 */
async function generateAppointmentSuggestions(
  suggestionData: z.infer<typeof AppointmentSuggestionSchema>,
  handwerkers: any[],
  orgId: string
): Promise<any[]> {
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

  // Generate suggestions for the next 14 days
  for (let day = 0; day < 14; day++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + day);
    
    // Skip weekends
    if (currentDate.getDay() === 0 || currentDate.getDay() === 6) {
      continue;
    }

    // Generate time slots for each handwerker
    for (const handwerker of handwerkers) {
      // Check existing appointments for this handwerker on this day
      const existingAppointments = await prisma.appointment.findMany({
        where: {
          userId: handwerker.id,
          scheduledAt: {
            gte: new Date(currentDate.setHours(8, 0, 0, 0)),
            lt: new Date(currentDate.setHours(18, 0, 0, 0))
          },
          status: {
            in: ['GEPLANT', 'BESTAETIGT']
          }
        }
      });

      // Generate available time slots (8 AM to 6 PM, 1-hour slots)
      const availableSlots = [];
      for (let hour = 8; hour < 18; hour++) {
        const slotStart = new Date(currentDate);
        slotStart.setHours(hour, 0, 0, 0);
        
        const slotEnd = new Date(slotStart);
        slotEnd.setMinutes(slotStart.getMinutes() + suggestionData.duration);

        // Check if slot conflicts with existing appointments
        const hasConflict = existingAppointments.some(apt => {
          const aptStart = new Date(apt.scheduledAt);
          const aptEnd = new Date(aptStart.getTime() + apt.duration * 60000);
          
          return (slotStart < aptEnd && slotEnd > aptStart);
        });

        if (!hasConflict && slotEnd.getHours() <= 18) {
          availableSlots.push({
            start: slotStart,
            end: slotEnd
          });
        }
      }

      // Add suggestions for available slots
      for (const slot of availableSlots.slice(0, 3)) { // Limit to 3 suggestions per handwerker per day
        suggestions.push({
          id: `temp-${Date.now()}-${Math.random()}`, // Temporary ID for frontend
          scheduledAt: slot.start.toISOString(),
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

  // Sort by date and limit to 10 suggestions
  return suggestions
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 10);
}

export default router;

