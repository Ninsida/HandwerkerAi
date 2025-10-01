import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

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
    
    // Find or create customer
    let customer = await prisma.customer.findFirst({
      where: {
        phone: customerPhone,
        orgId: 'default-org' // TODO: Get from context/auth
      }
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          orgId: 'default-org', // TODO: Get from context/auth
          name: 'Unbekannter Kunde',
          phone: customerPhone,
          source: 'WHATSAPP'
        }
      });
    }

    // Create ticket from WhatsApp message
    const ticket = await prisma.ticket.create({
      data: {
        orgId: customer.orgId,
        customerId: customer.id,
        title: `WhatsApp Anfrage von ${customer.name}`,
        description: webhookData.text?.body || 'Bild/Datei erhalten',
        source: 'WHATSAPP',
        priority: 'MITTEL',
        status: 'NEU'
      }
    });

    // Create message record
    await prisma.message.create({
      data: {
        ticketId: ticket.id,
        customerId: customer.id,
        content: webhookData.text?.body || 'Bild/Datei erhalten',
        type: 'INBOUND',
        channel: 'WHATSAPP',
        status: 'DELIVERED'
      }
    });

    // Send automatic acknowledgment
    // TODO: Implement WhatsApp message sending
    console.log(`Sending acknowledgment to ${customerPhone}`);

    res.status(200).json({ 
      success: true, 
      ticketId: ticket.id,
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

