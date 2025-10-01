import { chromium, FullConfig } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global setup...');

  // Setup test database
  await setupTestDatabase();

  // Setup test data
  await setupTestData();

  // Verify application is running
  await verifyApplication();

  console.log('✅ Global setup completed');
}

async function setupTestDatabase() {
  console.log('📊 Setting up test database...');
  
  try {
    // Reset database
    await prisma.$executeRaw`TRUNCATE TABLE "audit_logs", "offers", "messages", "appointments", "tickets", "customers", "users", "organizations" CASCADE`;
    
    // Create test organization
    const testOrg = await prisma.org.create({
      data: {
        id: 'test-org-123',
        name: 'Test Handwerker GmbH',
        address: 'Teststraße 123, 12345 Teststadt',
        phone: '+49123456789',
        email: 'test@handwerker-ai.com',
        settings: {
          timezone: 'Europe/Berlin',
          workingHours: {
            start: '08:00',
            end: '18:00',
            days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
          }
        }
      }
    });

    // Create test users
    const testUser = await prisma.user.create({
      data: {
        id: 'test-user-123',
        orgId: testOrg.id,
        email: 'hans@handwerker-ai.com',
        name: 'Hans Handwerker',
        role: 'HANDWERKER',
        phone: '+49987654321',
        specialties: ['Heizung', 'Sanitär'],
        isActive: true
      }
    });

    const adminUser = await prisma.user.create({
      data: {
        id: 'test-admin-123',
        orgId: testOrg.id,
        email: 'admin@handwerker-ai.com',
        name: 'Admin User',
        role: 'ADMIN',
        phone: '+49987654322',
        specialties: [],
        isActive: true
      }
    });

    console.log('✅ Test database setup completed');
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  }
}

async function setupTestData() {
  console.log('📝 Setting up test data...');
  
  try {
    // Create test customer
    const testCustomer = await prisma.customer.create({
      data: {
        id: 'test-customer-123',
        orgId: 'test-org-123',
        name: 'Max Mustermann',
        phone: '+49123456789',
        email: 'max.mustermann@example.com',
        address: 'Musterstraße 123, 12345 Musterstadt',
        notes: 'Test customer for E2E tests'
      }
    });

    // Create test ticket
    const testTicket = await prisma.ticket.create({
      data: {
        id: 'test-ticket-123',
        orgId: 'test-org-123',
        customerId: testCustomer.id,
        assignedUserId: 'test-user-123',
        title: 'Heizungsreparatur benötigt',
        description: 'Die Heizung funktioniert nicht mehr richtig. Es kommt nur kaltes Wasser aus den Heizkörpern.',
        status: 'NEU',
        priority: 'HOCH',
        category: 'Heizung',
        source: 'WEB',
        estimatedDuration: 120
      }
    });

    console.log('✅ Test data setup completed');
  } catch (error) {
    console.error('❌ Test data setup failed:', error);
    throw error;
  }
}

async function verifyApplication() {
  console.log('🔍 Verifying application is running...');
  
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    // Check if application is accessible
    const response = await page.goto('http://localhost:3000/health');
    
    if (!response || !response.ok()) {
      throw new Error('Application is not running or not accessible');
    }
    
    const healthData = await response.json();
    if (healthData.status !== 'healthy') {
      throw new Error('Application health check failed');
    }
    
    console.log('✅ Application verification completed');
  } catch (error) {
    console.error('❌ Application verification failed:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

export default globalSetup;






