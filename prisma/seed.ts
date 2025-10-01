import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Standard-Organisation erstellen
  const org = await prisma.org.upsert({
    where: { id: 'default-org' },
    update: {},
    create: {
      id: 'default-org',
      name: 'Handwerker AI Demo',
      address: 'Musterstraße 123, 12345 Musterstadt',
      phone: '+49 123 456789',
      email: 'info@handwerker-ai.com',
      settings: JSON.stringify({
        timezone: 'Europe/Berlin',
        workingHours: {
          start: '08:00',
          end: '18:00',
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
        },
        features: {
          whatsappIntegration: true,
          autoAppointments: true,
          pdfOffers: true,
          emailNotifications: true
        }
      })
    }
  });

  console.log('✅ Organization created:', org.name);

  // Demo-Benutzer erstellen
  const admin = await prisma.user.upsert({
    where: { email: 'admin@handwerker-ai.com' },
    update: {},
    create: {
      email: 'admin@handwerker-ai.com',
      name: 'Admin User',
      role: 'ADMIN',
      orgId: org.id,
      phone: '+49 123 456789',
      specialties: JSON.stringify(['Allgemein', 'Management'])
    }
  });

  const handwerker = await prisma.user.upsert({
    where: { email: 'hans@handwerker-ai.com' },
    update: {},
    create: {
      email: 'hans@handwerker-ai.com',
      name: 'Hans Handwerker',
      role: 'HANDWERKER',
      orgId: org.id,
      phone: '+49 123 456790',
      specialties: JSON.stringify(['Heizung', 'Sanitär'])
    }
  });

  const dispatcher = await prisma.user.upsert({
    where: { email: 'dispatcher@handwerker-ai.com' },
    update: {},
    create: {
      email: 'dispatcher@handwerker-ai.com',
      name: 'Maria Dispatcher',
      role: 'DISPATCHER',
      orgId: org.id,
      phone: '+49 123 456791',
      specialties: JSON.stringify(['Koordination', 'Terminplanung'])
    }
  });

  console.log('✅ Users created:', { admin: admin.name, handwerker: handwerker.name, dispatcher: dispatcher.name });

  // Demo-Kunden erstellen
  const customer1 = await prisma.customer.upsert({
    where: { 
      orgId_phone: {
        orgId: org.id,
        phone: '+49123456789'
      }
    },
    update: {},
    create: {
      orgId: org.id,
      name: 'Max Mustermann',
      phone: '+49123456789',
      email: 'max.mustermann@example.com',
      address: 'Musterstraße 123, 12345 Musterstadt',
      source: 'WEB'
    }
  });

  const customer2 = await prisma.customer.upsert({
    where: { 
      orgId_phone: {
        orgId: org.id,
        phone: '+49987654321'
      }
    },
    update: {},
    create: {
      orgId: org.id,
      name: 'Anna Schmidt',
      phone: '+49987654321',
      email: 'anna.schmidt@example.com',
      address: 'Beispielweg 456, 54321 Beispielstadt',
      source: 'WHATSAPP'
    }
  });

  console.log('✅ Customers created:', { customer1: customer1.name, customer2: customer2.name });

  // Demo-Tickets erstellen
  const ticket1 = await prisma.ticket.create({
    data: {
      orgId: org.id,
      customerId: customer1.id,
      assignedUserId: handwerker.id,
      title: 'Heizungsreparatur benötigt',
      description: 'Die Heizung funktioniert nicht mehr richtig. Es kommt nur kaltes Wasser aus den Heizkörpern. Das Problem besteht seit gestern.',
      status: 'NEU',
      priority: 'HOCH',
      category: 'Heizung',
      source: 'WEB',
      estimatedDuration: 120
    }
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      orgId: org.id,
      customerId: customer2.id,
      assignedUserId: handwerker.id,
      title: 'Wasserschaden in der Küche',
      description: 'Es ist Wasser unter der Spüle ausgetreten. Können Sie schnell vorbeikommen?',
      status: 'QUALIFIZIERT',
      priority: 'DRINGEND',
      category: 'Sanitär',
      source: 'WHATSAPP',
      estimatedDuration: 90
    }
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      orgId: org.id,
      customerId: customer1.id,
      assignedUserId: handwerker.id,
      title: 'Elektrische Installation',
      description: 'Neue Steckdosen in der Küche installieren',
      status: 'TERMIN',
      priority: 'MITTEL',
      category: 'Elektrik',
      source: 'WEB',
      estimatedDuration: 180
    }
  });

  console.log('✅ Tickets created:', { ticket1: ticket1.title, ticket2: ticket2.title, ticket3: ticket3.title });

  // Demo-Nachrichten erstellen
  await prisma.message.create({
    data: {
      ticketId: ticket1.id,
      customerId: customer1.id,
      content: 'Neue Anfrage über Web-Widget: Die Heizung funktioniert nicht mehr richtig.',
      type: 'INBOUND',
      channel: 'WEB',
      status: 'DELIVERED'
    }
  });

  await prisma.message.create({
    data: {
      ticketId: ticket2.id,
      customerId: customer2.id,
      content: 'Hallo, es ist Wasser unter der Spüle ausgetreten. Können Sie schnell vorbeikommen?',
      type: 'INBOUND',
      channel: 'WHATSAPP',
      status: 'DELIVERED'
    }
  });

  await prisma.message.create({
    data: {
      ticketId: ticket2.id,
      customerId: customer2.id,
      userId: handwerker.id,
      content: 'Hallo Frau Schmidt, ich komme heute Nachmittag vorbei. Ist 14:00 Uhr in Ordnung?',
      type: 'OUTBOUND',
      channel: 'WHATSAPP',
      status: 'SENT'
    }
  });

  console.log('✅ Messages created');

  // Demo-Termin erstellen
  const appointment = await prisma.appointment.create({
    data: {
      ticketId: ticket3.id,
      userId: handwerker.id,
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // In 2 Tagen
      duration: 180,
      status: 'BESTAETIGT',
      address: customer1.address,
      notes: 'Neue Steckdosen in der Küche installieren'
    }
  });

  console.log('✅ Appointment created for:', appointment.scheduledAt);

  // Demo-Angebot erstellen
  const offer = await prisma.offer.create({
    data: {
      ticketId: ticket3.id,
      customerId: customer1.id,
      userId: handwerker.id,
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
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 Tage gültig
      status: 'SENT'
    }
  });

  console.log('✅ Offer created:', offer.title, 'Total:', offer.totalAmount, '€');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Demo-Zugangsdaten:');
  console.log('Admin: admin@handwerker-ai.com / admin123');
  console.log('Handwerker: hans@handwerker-ai.com / handwerker123');
  console.log('Dispatcher: dispatcher@handwerker-ai.com / dispatcher123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
