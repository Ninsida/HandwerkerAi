import { test, expect, Page } from '@playwright/test';

// Test data
const testCustomer = {
  name: 'Max Mustermann',
  phone: '+49123456789',
  email: 'max.mustermann@example.com',
  address: 'Musterstraße 123, 12345 Musterstadt'
};

const testRequest = {
  title: 'Heizungsreparatur benötigt',
  description: 'Die Heizung funktioniert nicht mehr richtig. Es kommt nur kaltes Wasser aus den Heizkörpern.',
  category: 'Heizung',
  urgency: 'high' as const
};

const testHandwerker = {
  name: 'Hans Handwerker',
  email: 'hans@handwerker-ai.com',
  specialties: ['Heizung', 'Sanitär']
};

test.describe('Handwerker AI Complete Flow', () => {
  let ticketId: string;
  let appointmentId: string;
  let offerId: string;

  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:3000');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
  });

  test('Complete flow: Intake → Qualify → Suggest → Confirm → PDF → Mail', async ({ page }) => {
    // Step 1: Customer submits intake request via web widget
    await test.step('1. Customer Intake', async () => {
      await submitIntakeRequest(page);
      ticketId = await getCreatedTicketId(page);
      expect(ticketId).toBeTruthy();
    });

    // Step 2: Handwerker qualifies the request
    await test.step('2. Qualify Request', async () => {
      await qualifyRequest(page, ticketId);
      await expectTicketStatus(page, ticketId, 'QUALIFIZIERT');
    });

    // Step 3: System suggests appointment slots
    await test.step('3. Suggest Appointment', async () => {
      const suggestions = await getAppointmentSuggestions(page, ticketId);
      expect(suggestions.length).toBeGreaterThan(0);
      appointmentId = suggestions[0].id;
    });

    // Step 4: Confirm appointment
    await test.step('4. Confirm Appointment', async () => {
      await confirmAppointment(page, appointmentId);
      await expectTicketStatus(page, ticketId, 'TERMIN');
    });

    // Step 5: Generate PDF offer
    await test.step('5. Generate PDF Offer', async () => {
      const pdfResult = await generatePDFOffer(page, ticketId);
      expect(pdfResult.pdfUrl).toBeTruthy();
      offerId = pdfResult.offerId;
    });

    // Step 6: Send offer via email
    await test.step('6. Send Offer via Email', async () => {
      await sendOfferEmail(page, offerId);
      await expectTicketStatus(page, ticketId, 'ANGEBOT');
    });

    // Step 7: Mark as completed
    await test.step('7. Mark as Completed', async () => {
      await markTicketCompleted(page, ticketId);
      await expectTicketStatus(page, ticketId, 'ERLEDIGT');
    });
  });

  test('WhatsApp Integration Flow', async ({ page }) => {
    await test.step('WhatsApp Message Processing', async () => {
      // Simulate WhatsApp webhook
      const whatsappResponse = await page.request.post('/api/whatsapp/inbound', {
        data: {
          messageId: 'test-message-123',
          from: 'whatsapp:+49123456789',
          to: 'whatsapp:+49987654321',
          timestamp: new Date().toISOString(),
          type: 'text',
          text: {
            body: 'Hallo, ich brauche Hilfe bei meiner Heizung. Sie funktioniert nicht mehr.'
          }
        }
      });

      expect(whatsappResponse.ok()).toBeTruthy();
      const response = await whatsappResponse.json();
      expect(response.success).toBe(true);
      expect(response.ticketId).toBeTruthy();
    });
  });

  test('Pipeline Kanban Board', async ({ page }) => {
    await test.step('Verify Pipeline UI', async () => {
      // Navigate to dashboard
      await page.goto('http://localhost:3000/dashboard');
      await page.waitForLoadState('networkidle');

      // Check if all status columns are present
      const statusColumns = ['Neu', 'Qualifiziert', 'Termin', 'Angebot', 'Erledigt'];
      for (const status of statusColumns) {
        await expect(page.locator(`text=${status}`)).toBeVisible();
      }

      // Check if drag and drop is working
      const ticketCard = page.locator('[data-testid="ticket-card"]').first();
      if (await ticketCard.isVisible()) {
        const qualifiziertColumn = page.locator('[data-rbd-droppable-id="QUALIFIZIERT"]');
        await ticketCard.dragTo(qualifiziertColumn);
        
        // Verify ticket moved
        await expect(qualifiziertColumn.locator('[data-testid="ticket-card"]')).toBeVisible();
      }
    });
  });
});

// Helper functions
async function submitIntakeRequest(page: Page): Promise<void> {
  await page.goto('http://localhost:3000/intake');
  
  // Fill customer information
  await page.fill('[data-testid="customer-name"]', testCustomer.name);
  await page.fill('[data-testid="customer-phone"]', testCustomer.phone);
  await page.fill('[data-testid="customer-email"]', testCustomer.email);
  await page.fill('[data-testid="customer-address"]', testCustomer.address);
  
  // Fill request information
  await page.fill('[data-testid="request-title"]', testRequest.title);
  await page.fill('[data-testid="request-description"]', testRequest.description);
  await page.selectOption('[data-testid="request-category"]', testRequest.category);
  await page.selectOption('[data-testid="request-urgency"]', testRequest.urgency);
  
  // Submit form
  await page.click('[data-testid="submit-request"]');
  
  // Wait for success message
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
}

async function getCreatedTicketId(page: Page): Promise<string> {
  const successMessage = page.locator('[data-testid="success-message"]');
  const ticketIdText = await successMessage.textContent();
  const match = ticketIdText?.match(/Ticket ID: (\w+)/);
  return match ? match[1] : '';
}

async function qualifyRequest(page: Page, ticketId: string): Promise<void> {
  await page.goto(`http://localhost:3000/dashboard`);
  
  // Find and click on the ticket
  const ticketCard = page.locator(`[data-testid="ticket-${ticketId}"]`);
  await ticketCard.click();
  
  // Open ticket modal
  await expect(page.locator('[data-testid="ticket-modal"]')).toBeVisible();
  
  // Update status to qualified
  await page.selectOption('[data-testid="ticket-status"]', 'QUALIFIZIERT');
  await page.fill('[data-testid="ticket-notes"]', 'Request qualified - customer needs heating repair');
  
  // Assign to handwerker
  await page.selectOption('[data-testid="assign-handwerker"]', testHandwerker.email);
  
  // Save changes
  await page.click('[data-testid="save-ticket"]');
  
  // Close modal
  await page.click('[data-testid="close-modal"]');
}

async function expectTicketStatus(page: Page, ticketId: string, expectedStatus: string): Promise<void> {
  const ticketCard = page.locator(`[data-testid="ticket-${ticketId}"]`);
  await expect(ticketCard.locator(`[data-testid="ticket-status"]`)).toHaveText(expectedStatus);
}

async function getAppointmentSuggestions(page: Page, ticketId: string): Promise<any[]> {
  // Click on ticket to open modal
  const ticketCard = page.locator(`[data-testid="ticket-${ticketId}"]`);
  await ticketCard.click();
  
  // Click suggest appointment button
  await page.click('[data-testid="suggest-appointment"]');
  
  // Wait for suggestions to load
  await expect(page.locator('[data-testid="appointment-suggestions"]')).toBeVisible();
  
  // Get suggestions
  const suggestions = await page.locator('[data-testid="appointment-suggestion"]').all();
  const suggestionData = [];
  
  for (const suggestion of suggestions) {
    const id = await suggestion.getAttribute('data-appointment-id');
    const date = await suggestion.locator('[data-testid="appointment-date"]').textContent();
    const handwerker = await suggestion.locator('[data-testid="appointment-handwerker"]').textContent();
    
    suggestionData.push({ id, date, handwerker });
  }
  
  return suggestionData;
}

async function confirmAppointment(page: Page, appointmentId: string): Promise<void> {
  // Click on the appointment suggestion
  await page.click(`[data-appointment-id="${appointmentId}"]`);
  
  // Add notes
  await page.fill('[data-testid="appointment-notes"]', 'Confirmed appointment for heating repair');
  
  // Confirm appointment
  await page.click('[data-testid="confirm-appointment"]');
  
  // Wait for confirmation
  await expect(page.locator('[data-testid="appointment-confirmed"]')).toBeVisible();
}

async function generatePDFOffer(page: Page, ticketId: string): Promise<{ pdfUrl: string; offerId: string }> {
  // Click on ticket to open modal
  const ticketCard = page.locator(`[data-testid="ticket-${ticketId}"]`);
  await ticketCard.click();
  
  // Click generate offer button
  await page.click('[data-testid="generate-offer"]');
  
  // Wait for PDF generation
  await expect(page.locator('[data-testid="pdf-generated"]')).toBeVisible();
  
  // Get PDF URL and offer ID
  const pdfUrl = await page.locator('[data-testid="pdf-url"]').textContent();
  const offerId = await page.locator('[data-testid="offer-id"]').textContent();
  
  return { pdfUrl: pdfUrl || '', offerId: offerId || '' };
}

async function sendOfferEmail(page: Page, offerId: string): Promise<void> {
  // Click send email button
  await page.click('[data-testid="send-offer-email"]');
  
  // Wait for email sent confirmation
  await expect(page.locator('[data-testid="email-sent"]')).toBeVisible();
}

async function markTicketCompleted(page: Page, ticketId: string): Promise<void> {
  // Click on ticket to open modal
  const ticketCard = page.locator(`[data-testid="ticket-${ticketId}"]`);
  await ticketCard.click();
  
  // Update status to completed
  await page.selectOption('[data-testid="ticket-status"]', 'ERLEDIGT');
  await page.fill('[data-testid="completion-notes"]', 'Job completed successfully');
  
  // Save changes
  await page.click('[data-testid="save-ticket"]');
  
  // Close modal
  await page.click('[data-testid="close-modal"]');
}






