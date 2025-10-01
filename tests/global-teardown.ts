import { FullConfig } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global teardown...');

  try {
    // Clean up test data
    await cleanupTestData();
    
    // Close database connection
    await prisma.$disconnect();
    
    console.log('✅ Global teardown completed');
  } catch (error) {
    console.error('❌ Global teardown failed:', error);
    throw error;
  }
}

async function cleanupTestData() {
  console.log('🗑️ Cleaning up test data...');
  
  try {
    // Delete test data in reverse order of dependencies
    await prisma.auditLog.deleteMany({
      where: {
        orgId: 'test-org-123'
      }
    });

    await prisma.offer.deleteMany({
      where: {
        ticket: {
          orgId: 'test-org-123'
        }
      }
    });

    await prisma.message.deleteMany({
      where: {
        ticket: {
          orgId: 'test-org-123'
        }
      }
    });

    await prisma.appointment.deleteMany({
      where: {
        ticket: {
          orgId: 'test-org-123'
        }
      }
    });

    await prisma.ticket.deleteMany({
      where: {
        orgId: 'test-org-123'
      }
    });

    await prisma.customer.deleteMany({
      where: {
        orgId: 'test-org-123'
      }
    });

    await prisma.user.deleteMany({
      where: {
        orgId: 'test-org-123'
      }
    });

    await prisma.org.deleteMany({
      where: {
        id: 'test-org-123'
      }
    });

    console.log('✅ Test data cleanup completed');
  } catch (error) {
    console.error('❌ Test data cleanup failed:', error);
    throw error;
  }
}

export default globalTeardown;






