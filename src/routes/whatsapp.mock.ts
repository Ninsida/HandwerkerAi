import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { mockCustomers, mockTickets } from '../data/mockData';

const router = Router();

// WhatsApp webhook validation schema
const WhatsAppWebhookSchema = z.object({
  messageId: z.string(),
  from: z.string(),
  to: z.string(),
  timestamp: z.string(),
  type: z.enum(['text', 'image', 'document']),
  text: z.object({
    body: z.string()
  }).optional(),
  image: z.object({
    id: z.string(),
    mime_type: z.string(),
    sha256: z.string()
  }).optional()
});

/**
 * POST /api/whatsapp/inbound
 * Sandbox webhook endpoint for receiving WhatsApp messages
 */
router.post('/inbound', async (req: Request, res: Response) => {
  try {
    // Validate webhook signature (implement based on WhatsApp Business API)
    const signature = req.headers['x-hub-signature-256'];
    if (!signature) {
      return res.status(401).json({ error: 'Missing signature' });
    }

    // Parse and validate request body
    const webhookData = WhatsAppWebhookSchema.parse(req.body);
    
    // Extract customer information from phone number
    const customerPhone = webhookData.from.replace('whatsapp:', '');
    
    // Find or create customer (mock implementation)
    let customer = mockCustomers.find(c => c.phone === customerPhone);
    
    if (!customer) {
      // Create new customer
      const newCustomer = {
        id: `customer-${Date.now()}`,
        name: 'Unbekannter Kunde',
        phone: customerPhone,
        email: undefined,
        address: undefined,
        orgId: 'default-org'
      };
      mockCustomers.push(newCustomer);
      customer = newCustomer;
    }

    // Create ticket from WhatsApp message (mock implementation)
    const newTicket = {
      id: `ticket-${Date.now()}`,
      title: `WhatsApp Anfrage von ${customer.name}`,
      description: webhookData.text?.body || 'Bild/Datei erhalten',
      status: 'NEU' as const,
      priority: 'MITTEL' as const,
      customer: customer,
      assignedUser: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    mockTickets.push(newTicket);

    // Send automatic acknowledgment
    console.log(`Sending acknowledgment to ${customerPhone}`);

    res.status(200).json({ 
      success: true, 
      ticketId: newTicket.id,
      message: 'WhatsApp message processed successfully' 
    });

  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'Failed to process WhatsApp message' 
    });
  }
});

export default router;



