# Handwerker AI

Ein intelligentes System zur Automatisierung von Handwerker-Services mit WhatsApp-Integration, Terminplanung und Angebotserstellung.

## Problem

Handwerker-Betriebe stehen vor der Herausforderung, Kundenanfragen effizient zu verwalten, Termine zu koordinieren und professionelle Angebote zu erstellen. Der manuelle Prozess von der ersten Kundenanfrage bis zur Auftragsabwicklung ist zeitaufwändig und fehleranfällig.

**Hauptprobleme:**
- Fragmentierte Kommunikation über verschiedene Kanäle (Telefon, E-Mail, WhatsApp)
- Manuelle Terminplanung und -koordination
- Zeitaufwändige Angebotserstellung
- Fehlende Nachverfolgung des Kundenstatus
- Inkonsistente Dokumentation von Kundenanfragen

## Zielkunden

### Primäre Zielgruppe
- **Klein- und Mittelständische Handwerker-Betriebe** (1-50 Mitarbeiter)
- **Fachbereiche:** Sanitär, Elektrik, Heizung, Maler, Tischler, Dachdecker
- **Umsatz:** 100.000€ - 5.000.000€ pro Jahr

### Sekundäre Zielgruppe
- **Handwerker-Netzwerke** und Franchise-Systeme
- **Facility Management** Unternehmen
- **Bauunternehmen** mit Handwerker-Services

## User Stories

### 1. WhatsApp-Integration für Kundenanfragen
**Als** Handwerker-Betrieb  
**Möchte ich** Kundenanfragen automatisch über WhatsApp empfangen und kategorisieren  
**Damit** ich keine Anfragen verpasse und schnell reagieren kann

**Akzeptanzkriterien:**
- WhatsApp-Nachrichten werden automatisch als Tickets erstellt
- Kundeninformationen werden extrahiert und gespeichert
- Anfragen werden nach Dringlichkeit kategorisiert
- Automatische Bestätigung an Kunden wird versendet

### 2. Intelligente Terminplanung
**Als** Handwerker  
**Möchte ich** verfügbare Termine automatisch vorschlagen  
**Damit** ich effizient planen und Kunden schnell einen Termin anbieten kann

**Akzeptanzkriterien:**
- System schlägt verfügbare Termine basierend auf Kalender vor
- Berücksichtigung von Fahrzeiten und Arbeitsdauer
- Automatische Terminbestätigung per WhatsApp
- Kalender-Integration mit Outlook/Google

### 3. Automatische Angebotserstellung
**Als** Handwerker  
**Möchte ich** professionelle Angebote basierend auf Kundenanfragen generieren  
**Damit** ich Zeit spare und konsistente Angebote erstelle

**Akzeptanzkriterien:**
- Angebote werden aus vordefinierten Templates generiert
- Kundeninformationen werden automatisch eingefügt
- PDF-Export mit Firmenbranding
- Automatischer Versand per E-Mail/WhatsApp

### 4. Pipeline-Management
**Als** Handwerker-Betrieb  
**Möchte ich** alle Kundenanfragen in einer übersichtlichen Pipeline verwalten  
**Damit** ich den Status jeder Anfrage verfolgen und nichts vergessen kann

**Akzeptanzkriterien:**
- Kanban-Board mit Status: Neu → Qualifiziert → Termin → Angebot → Erledigt
- Drag & Drop Funktionalität
- Filterung nach Status, Datum, Handwerker
- Automatische Status-Updates

### 5. Kundenkommunikation
**Als** Kunde  
**Möchte ich** über den Status meiner Anfrage informiert werden  
**Damit** ich weiß, wann der Handwerker kommt und was zu erwarten ist

**Akzeptanzkriterien:**
- Automatische Status-Updates per WhatsApp
- Terminbestätigungen mit Details
- Angebotsversand mit Download-Link
- Erinnerungen vor Terminen

## ER-Diagramm (Text)

```
Organisation (Org)
├── id: UUID (PK)
├── name: String
├── address: String
├── phone: String
├── email: String
├── settings: JSON
└── createdAt: DateTime

User (Handwerker)
├── id: UUID (PK)
├── orgId: UUID (FK → Org.id)
├── email: String (unique)
├── name: String
├── role: Enum (ADMIN, HANDWERKER, DISPATCHER)
├── phone: String
├── specialties: String[]
└── isActive: Boolean

Customer
├── id: UUID (PK)
├── orgId: UUID (FK → Org.id)
├── name: String
├── phone: String (unique)
├── email: String
├── address: String
├── notes: Text
└── createdAt: DateTime

Ticket (Kundenanfrage)
├── id: UUID (PK)
├── orgId: UUID (FK → Org.id)
├── customerId: UUID (FK → Customer.id)
├── assignedUserId: UUID (FK → User.id)
├── title: String
├── description: Text
├── status: Enum (NEU, QUALIFIZIERT, TERMIN, ANGEBOT, ERLEDIGT)
├── priority: Enum (NIEDRIG, MITTEL, HOCH, DRINGEND)
├── category: String
├── source: Enum (WHATSAPP, WEB, TELEFON, EMAIL)
├── estimatedDuration: Integer (minutes)
├── createdAt: DateTime
└── updatedAt: DateTime

Appointment
├── id: UUID (PK)
├── ticketId: UUID (FK → Ticket.id)
├── userId: UUID (FK → User.id)
├── scheduledAt: DateTime
├── duration: Integer (minutes)
├── status: Enum (GEPLANT, BESTAETIGT, ABGESCHLOSSEN, ABGEBROCHEN)
├── address: String
├── notes: Text
└── createdAt: DateTime

Message (Kommunikation)
├── id: UUID (PK)
├── ticketId: UUID (FK → Ticket.id)
├── customerId: UUID (FK → Customer.id)
├── userId: UUID (FK → User.id, nullable)
├── content: Text
├── type: Enum (INBOUND, OUTBOUND)
├── channel: Enum (WHATSAPP, EMAIL, SMS)
├── status: Enum (SENT, DELIVERED, READ, FAILED)
└── createdAt: DateTime

Offer (Angebot)
├── id: UUID (PK)
├── ticketId: UUID (FK → Ticket.id)
├── customerId: UUID (FK → Customer.id)
├── userId: UUID (FK → User.id)
├── title: String
├── description: Text
├── items: JSON (Array of offer items)
├── totalAmount: Decimal
├── validUntil: DateTime
├── status: Enum (DRAFT, SENT, ACCEPTED, REJECTED, EXPIRED)
├── pdfPath: String
└── createdAt: DateTime

AuditLog
├── id: UUID (PK)
├── orgId: UUID (FK → Org.id)
├── userId: UUID (FK → User.id, nullable)
├── entityType: String
├── entityId: UUID
├── action: Enum (CREATE, UPDATE, DELETE)
├── oldValues: JSON
├── newValues: JSON
├── ipAddress: String
└── createdAt: DateTime
```

## API Contract

### Base URL
```
https://api.handwerker-ai.com/v1
```

### Authentication
```http
Authorization: Bearer <jwt_token>
```

### Endpoints

#### WhatsApp Integration
```http
POST /api/whatsapp/inbound
Content-Type: application/json

{
  "messageId": "string",
  "from": "string",
  "to": "string", 
  "timestamp": "string",
  "type": "text|image|document",
  "text": {
    "body": "string"
  },
  "image": {
    "id": "string",
    "mime_type": "string",
    "sha256": "string"
  }
}
```

#### Web Widget Intake
```http
POST /api/intake
Content-Type: application/json

{
  "customer": {
    "name": "string",
    "phone": "string",
    "email": "string",
    "address": "string"
  },
  "request": {
    "title": "string",
    "description": "string",
    "category": "string",
    "urgency": "low|medium|high|urgent",
    "preferredDate": "string (ISO 8601)"
  }
}
```

#### Appointment Management
```http
POST /api/appointment/suggest
Content-Type: application/json

{
  "ticketId": "uuid",
  "duration": "integer (minutes)",
  "preferredDate": "string (ISO 8601)",
  "address": "string"
}

Response:
{
  "suggestions": [
    {
      "id": "uuid",
      "scheduledAt": "string (ISO 8601)",
      "duration": "integer",
      "handwerker": {
        "id": "uuid",
        "name": "string",
        "specialties": ["string"]
      }
    }
  ]
}

POST /api/appointment/confirm
Content-Type: application/json

{
  "appointmentId": "uuid",
  "notes": "string"
}
```

#### Offer Generation
```http
POST /api/offer/:id/pdf
Content-Type: application/json

{
  "template": "string",
  "customFields": {
    "string": "string"
  }
}

Response:
{
  "pdfUrl": "string",
  "expiresAt": "string (ISO 8601)"
}
```

#### Pipeline Management
```http
GET /api/tickets
Query Parameters:
- status: neu|qualifiziert|termin|angebot|erledigt
- assignedTo: uuid
- dateFrom: string (ISO 8601)
- dateTo: string (ISO 8601)

Response:
{
  "tickets": [
    {
      "id": "uuid",
      "title": "string",
      "status": "string",
      "priority": "string",
      "customer": {
        "name": "string",
        "phone": "string"
      },
      "assignedTo": {
        "id": "uuid",
        "name": "string"
      },
      "createdAt": "string (ISO 8601)",
      "updatedAt": "string (ISO 8601)"
    }
  ],
  "pagination": {
    "page": "integer",
    "limit": "integer",
    "total": "integer"
  }
}

PUT /api/tickets/:id/status
Content-Type: application/json

{
  "status": "neu|qualifiziert|termin|angebot|erledigt",
  "notes": "string"
}
```

### Error Responses
```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {
        "field": "string",
        "message": "string"
      }
    ]
  }
}

HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or missing authentication token"
  }
}

HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```

## Technologie-Stack

- **Backend:** Node.js, Express.js, TypeScript
- **Database:** PostgreSQL mit Prisma ORM
- **Frontend:** React, Next.js, Tailwind CSS
- **WhatsApp:** WhatsApp Business API
- **PDF Generation:** Puppeteer
- **Testing:** Playwright, Jest
- **Deployment:** Docker, AWS/GCP

## Getting Started

1. **Repository klonen**
```bash
git clone https://github.com/your-org/handwerker-ai.git
cd handwerker-ai
```

2. **Dependencies installieren**
```bash
npm install
```

3. **Environment Setup**
```bash
cp .env.example .env
# .env Datei mit eigenen Werten konfigurieren
```

4. **Database Setup**
```bash
npx prisma migrate dev
npx prisma generate
```

5. **Development Server starten**
```bash
npm run dev
```

## Lizenz

MIT License - siehe [LICENSE](LICENSE) Datei für Details.

