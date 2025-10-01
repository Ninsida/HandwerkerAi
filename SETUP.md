# Handwerker AI - Setup Anleitung

## Übersicht

Handwerker AI ist ein intelligentes System zur Automatisierung von Handwerker-Services mit WhatsApp-Integration, Terminplanung und Angebotserstellung.

## Voraussetzungen

- Node.js 18+ 
- PostgreSQL 13+
- npm oder yarn
- Git

## Installation

### 1. Repository klonen

```bash
git clone <repository-url>
cd handwerker-ai
```

### 2. Dependencies installieren

```bash
npm install
```

### 3. Environment Setup

```bash
cp env.example .env
```

Bearbeiten Sie die `.env` Datei mit Ihren Konfigurationswerten:

```env
# Database Configuration
DATABASE_URL="postgresql://username:password@localhost:5432/handwerker_ai?schema=public"

# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_EXPIRES_IN="7d"

# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN="your-whatsapp-access-token"
WHATSAPP_PHONE_NUMBER_ID="your-phone-number-id"
WHATSAPP_WEBHOOK_VERIFY_TOKEN="your-webhook-verify-token"
WHATSAPP_BUSINESS_ACCOUNT_ID="your-business-account-id"

# Feature Flags
FEATURE_WHATSAPP_INTEGRATION=true
FEATURE_AUTO_APPOINTMENTS=true
FEATURE_PDF_OFFERS=true
FEATURE_EMAIL_NOTIFICATIONS=true
FEATURE_ADVANCED_ANALYTICS=false
FEATURE_MULTI_LANGUAGE_SUPPORT=false
FEATURE_CALENDAR_INTEGRATION=true
FEATURE_CUSTOMER_PORTAL=false
```

### 4. Datenbank Setup

```bash
# Prisma Client generieren
npm run db:generate

# Datenbank Migrationen ausführen
npm run db:migrate

# (Optional) Prisma Studio öffnen
npm run db:studio
```

### 5. Seed-Daten erstellen

Erstellen Sie eine `prisma/seed.ts` Datei:

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Standard-Organisation erstellen
  const org = await prisma.org.upsert({
    where: { id: 'default-org' },
    update: {},
    create: {
      id: 'default-org',
      name: 'Handwerker AI Demo',
      address: 'Musterstraße 123, 12345 Musterstadt',
      phone: '+49 123 456789',
      email: 'info@handwerker-ai.com'
    }
  });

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
      specialties: ['Allgemein']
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
      specialties: ['Heizung', 'Sanitär']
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
      specialties: ['Koordination']
    }
  });

  console.log('Seed-Daten erfolgreich erstellt!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Führen Sie das Seed-Script aus:

```bash
npx tsx prisma/seed.ts
```

## Entwicklung

### Backend starten

```bash
npm run dev
```

Das Backend läuft auf `http://localhost:3000`

### Frontend starten

```bash
# In einem neuen Terminal
npm run dev:frontend
```

Das Frontend läuft auf `http://localhost:3001`

### Tests ausführen

```bash
# Unit Tests
npm test

# E2E Tests
npm run test:e2e

# E2E Tests mit UI
npm run test:e2e:ui
```

## API Endpoints

### Authentifizierung

- `POST /api/auth/login` - Benutzer anmelden
- `POST /api/auth/register` - Benutzer registrieren
- `GET /api/auth/me` - Aktueller Benutzer
- `POST /api/auth/refresh` - Token erneuern

### Tickets

- `GET /api/tickets` - Alle Tickets abrufen
- `GET /api/tickets/:id` - Einzelnes Ticket abrufen
- `PUT /api/tickets/:id` - Ticket aktualisieren
- `PUT /api/tickets/:id/status` - Ticket-Status ändern

### WhatsApp

- `POST /api/whatsapp/inbound` - WhatsApp Webhook

### Intake

- `POST /api/intake` - Kundenanfrage über Web-Widget

### Termine

- `POST /api/appointment/suggest` - Terminvorschläge
- `POST /api/appointment/confirm` - Termin bestätigen

### Angebote

- `POST /api/offer/:id/pdf` - PDF-Angebot generieren

### Feature Flags

- `GET /api/feature-flags` - Feature Flags abrufen
- `GET /api/feature-flags/all` - Alle Feature Flags (Admin)

## Demo-Zugangsdaten

Nach dem Setup können Sie sich mit folgenden Accounts anmelden:

- **Admin**: admin@handwerker-ai.com / admin123
- **Handwerker**: hans@handwerker-ai.com / handwerker123  
- **Dispatcher**: dispatcher@handwerker-ai.com / dispatcher123

## Features

### ✅ Implementiert

- [x] Backend API mit Express.js und TypeScript
- [x] PostgreSQL Datenbank mit Prisma ORM
- [x] JWT-basierte Authentifizierung
- [x] Feature Flag System
- [x] Ticket Management System
- [x] Pipeline Kanban Board
- [x] WhatsApp Webhook Integration
- [x] PDF-Angebotserstellung
- [x] Terminplanung
- [x] React Frontend
- [x] E2E Tests mit Playwright

### 🚧 In Entwicklung

- [ ] WhatsApp Business API Integration
- [ ] E-Mail-Benachrichtigungen
- [ ] Kalender-Integration (Google/Outlook)
- [ ] Mobile App
- [ ] Erweiterte Analytics

## Deployment

### Docker

```bash
# Docker Image erstellen
docker build -t handwerker-ai .

# Container starten
docker run -p 3000:3000 --env-file .env handwerker-ai
```

### Production Build

```bash
# Backend builden
npm run build

# Frontend builden
npm run build:frontend

# Production starten
npm start
```

## Troubleshooting

### Häufige Probleme

1. **Datenbankverbindung fehlgeschlagen**
   - Überprüfen Sie die `DATABASE_URL` in der `.env` Datei
   - Stellen Sie sicher, dass PostgreSQL läuft

2. **JWT Token Fehler**
   - Überprüfen Sie `JWT_SECRET` in der `.env` Datei
   - Token sind 7 Tage gültig (Standard)

3. **Feature Flags funktionieren nicht**
   - Überprüfen Sie die Feature Flag Umgebungsvariablen
   - Standard-Flags sind in `src/middleware/featureFlags.ts` definiert

4. **Frontend lädt nicht**
   - Überprüfen Sie, ob das Backend läuft
   - Überprüfen Sie die CORS-Konfiguration

### Logs

```bash
# Backend Logs
npm run dev

# Datenbank Logs
npm run db:studio
```

## Support

Bei Problemen oder Fragen:

1. Überprüfen Sie die Logs
2. Schauen Sie in die GitHub Issues
3. Erstellen Sie ein neues Issue mit detaillierter Beschreibung

## Lizenz

MIT License - siehe [LICENSE](LICENSE) Datei für Details.
