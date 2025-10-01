import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { findTicketById, mockUsers, mockCustomers } from '../data/mockData';

const router = Router();

// PDF generation schema
const PDFGenerationSchema = z.object({
  template: z.string().optional().default('default'),
  customFields: z.record(z.string()).optional()
});

/**
 * POST /api/offer/:id/pdf
 * Generate PDF for an offer
 */
router.post('/:id/pdf', async (req: Request, res: Response) => {
  try {
    const offerId = req.params.id;
    
    // Validate request body
    const pdfData = PDFGenerationSchema.parse(req.body);
    
    // Get organization ID from context (TODO: implement proper auth)
    const orgId = 'default-org';
    
    // Mock offer data
    const mockOffer = {
      id: offerId,
      ticketId: 'ticket-3',
      customerId: 'customer-1',
      userId: 'user-2',
      title: 'Elektrische Installation - Küche',
      description: 'Installation von 3 neuen Steckdosen in der Küche inklusive Verkabelung und Anschluss.',
      items: JSON.stringify([
        {
          description: 'Steckdose 1',
          quantity: 1,
          unitPrice: 45.00,
          totalPrice: 45.00
        },
        {
          description: 'Steckdose 2',
          quantity: 1,
          unitPrice: 45.00,
          totalPrice: 45.00
        },
        {
          description: 'Steckdose 3',
          quantity: 1,
          unitPrice: 45.00,
          totalPrice: 45.00
        },
        {
          description: 'Arbeitszeit (3h)',
          quantity: 3,
          unitPrice: 60.00,
          totalPrice: 180.00
        }
      ]),
      totalAmount: 315.00,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'SENT',
      pdfPath: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ticket: {
        customer: mockCustomers[0],
        assignedUser: mockUsers[1]
      },
      customer: mockCustomers[0],
      user: mockUsers[1]
    };

    // Mock PDF generation (in real implementation, you would use Puppeteer)
    const fileName = `offer-${offerId}-${Date.now()}.pdf`;
    const filePath = `/uploads/offers/${fileName}`;

    // Update offer with PDF path (mock)
    mockOffer.pdfPath = filePath;
    mockOffer.status = 'SENT';

    res.status(200).json({
      success: true,
      pdfUrl: filePath,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      message: 'PDF generated successfully'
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

    console.error('PDF generation error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to generate PDF'
    });
  }
});

export default router;



