import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs/promises';

const router = Router();
const prisma = new PrismaClient();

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
    const orgId = 'default-org'; // TODO: Get from JWT token or session
    
    // Fetch offer with related data
    const offer = await prisma.offer.findFirst({
      where: {
        id: offerId,
        ticket: {
          orgId: orgId
        }
      },
      include: {
        ticket: {
          include: {
            customer: true,
            assignedUser: true
          }
        },
        customer: true,
        user: true
      }
    });

    if (!offer) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Offer not found'
      });
    }

    // Generate PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    
    // Create HTML content for the offer
    const htmlContent = generateOfferHTML(offer, pdfData.customFields);
    
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      }
    });

    await browser.close();

    // Save PDF to file system
    const uploadsDir = path.join(process.cwd(), 'uploads', 'offers');
    await fs.mkdir(uploadsDir, { recursive: true });
    
    const fileName = `offer-${offerId}-${Date.now()}.pdf`;
    const filePath = path.join(uploadsDir, fileName);
    
    await fs.writeFile(filePath, pdfBuffer);

    // Update offer with PDF path
    await prisma.offer.update({
      where: { id: offerId },
      data: { 
        pdfPath: filePath,
        status: 'SENT'
      }
    });

    // TODO: Send PDF via email/WhatsApp to customer
    // TODO: Generate signed URL for PDF download

    res.status(200).json({
      success: true,
      pdfUrl: `/uploads/offers/${fileName}`, // TODO: Generate signed URL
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

/**
 * Generate HTML content for offer PDF
 */
function generateOfferHTML(offer: any, customFields?: Record<string, string>): string {
  const items = Array.isArray(offer.items) ? offer.items : [];
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Angebot - ${offer.title}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #007bff;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .customer-info {
          background-color: #f8f9fa;
          padding: 15px;
          border-radius: 5px;
          margin-bottom: 20px;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        .items-table th,
        .items-table td {
          border: 1px solid #ddd;
          padding: 12px;
          text-align: left;
        }
        .items-table th {
          background-color: #007bff;
          color: white;
        }
        .total {
          text-align: right;
          font-size: 1.2em;
          font-weight: bold;
          margin-top: 20px;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
          font-size: 0.9em;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Angebot</h1>
        <h2>${offer.title}</h2>
        <p>Angebotsnummer: ${offer.id}</p>
        <p>Datum: ${new Date(offer.createdAt).toLocaleDateString('de-DE')}</p>
      </div>

      <div class="customer-info">
        <h3>Kundeninformationen</h3>
        <p><strong>Name:</strong> ${offer.customer.name}</p>
        <p><strong>Telefon:</strong> ${offer.customer.phone}</p>
        ${offer.customer.email ? `<p><strong>E-Mail:</strong> ${offer.customer.email}</p>` : ''}
        ${offer.customer.address ? `<p><strong>Adresse:</strong> ${offer.customer.address}</p>` : ''}
      </div>

      <div class="description">
        <h3>Beschreibung</h3>
        <p>${offer.description}</p>
      </div>

      ${items.length > 0 ? `
        <table class="items-table">
          <thead>
            <tr>
              <th>Position</th>
              <th>Beschreibung</th>
              <th>Menge</th>
              <th>Einzelpreis</th>
              <th>Gesamtpreis</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item: any, index: number) => `
              <tr>
                <td>${index + 1}</td>
                <td>${item.description || ''}</td>
                <td>${item.quantity || 1}</td>
                <td>${item.unitPrice ? item.unitPrice.toFixed(2) + ' €' : ''}</td>
                <td>${item.totalPrice ? item.totalPrice.toFixed(2) + ' €' : ''}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : ''}

      <div class="total">
        <p>Gesamtbetrag: ${offer.totalAmount.toFixed(2)} €</p>
      </div>

      ${offer.validUntil ? `
        <div class="validity">
          <p><strong>Gültig bis:</strong> ${new Date(offer.validUntil).toLocaleDateString('de-DE')}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>Bei Fragen stehen wir Ihnen gerne zur Verfügung.</p>
        <p>Mit freundlichen Grüßen,<br>${offer.user.name}</p>
      </div>
    </body>
    </html>
  `;
}

export default router;

