# Handwerker AI - Deployment Guide

## Übersicht

Dieses Dokument beschreibt verschiedene Deployment-Optionen für Handwerker AI.

## Lokale Entwicklung

### Voraussetzungen

- Node.js 18+
- PostgreSQL 13+
- npm oder yarn

### Setup

```bash
# Repository klonen
git clone <repository-url>
cd handwerker-ai

# Dependencies installieren
npm install

# Environment konfigurieren
cp env.example .env
# Bearbeiten Sie .env mit Ihren Werten

# Datenbank setup
npm run db:generate
npm run db:migrate
npm run db:seed

# Entwicklungsserver starten
npm run dev
```

## Docker Deployment

### Einfaches Docker Setup

```bash
# Image erstellen
docker build -t handwerker-ai .

# Container starten
docker run -d \
  --name handwerker-ai \
  -p 3000:3000 \
  --env-file .env \
  handwerker-ai
```

### Docker Compose (Empfohlen)

```bash
# Alle Services starten
docker-compose up -d

# Logs anzeigen
docker-compose logs -f

# Services stoppen
docker-compose down
```

### Docker Compose mit Volumes

```bash
# Mit persistenten Daten
docker-compose up -d

# Datenbank zurücksetzen
docker-compose exec app npm run db:reset
```

## Production Deployment

### 1. Server Setup

#### Ubuntu/Debian

```bash
# System aktualisieren
sudo apt update && sudo apt upgrade -y

# Node.js installieren
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# PostgreSQL installieren
sudo apt install postgresql postgresql-contrib -y

# Nginx installieren
sudo apt install nginx -y

# PM2 installieren
sudo npm install -g pm2
```

#### CentOS/RHEL

```bash
# Node.js installieren
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# PostgreSQL installieren
sudo yum install postgresql-server postgresql-contrib -y
sudo postgresql-setup initdb
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Nginx installieren
sudo yum install nginx -y
```

### 2. Datenbank Setup

```bash
# PostgreSQL konfigurieren
sudo -u postgres psql

# Datenbank und Benutzer erstellen
CREATE DATABASE handwerker_ai;
CREATE USER handwerker WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE handwerker_ai TO handwerker;
\q
```

### 3. Anwendung Deployen

```bash
# Repository klonen
git clone <repository-url> /opt/handwerker-ai
cd /opt/handwerker-ai

# Dependencies installieren
npm ci --production

# Environment konfigurieren
cp env.example .env
# Bearbeiten Sie .env mit Production-Werten

# Datenbank migrieren
npm run db:generate
npm run db:migrate
npm run db:seed

# Anwendung builden
npm run build

# PM2 konfigurieren
pm2 start dist/app.js --name handwerker-ai
pm2 save
pm2 startup
```

### 4. Nginx Konfiguration

```bash
# Nginx Konfiguration erstellen
sudo nano /etc/nginx/sites-available/handwerker-ai
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Site aktivieren
sudo ln -s /etc/nginx/sites-available/handwerker-ai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5. SSL mit Let's Encrypt

```bash
# Certbot installieren
sudo apt install certbot python3-certbot-nginx -y

# SSL-Zertifikat erstellen
sudo certbot --nginx -d your-domain.com

# Automatische Erneuerung testen
sudo certbot renew --dry-run
```

## Cloud Deployment

### AWS

#### EC2 + RDS

1. **EC2 Instance erstellen**
   - Ubuntu 20.04 LTS
   - t3.medium oder größer
   - Security Group: HTTP (80), HTTPS (443), SSH (22)

2. **RDS PostgreSQL erstellen**
   - PostgreSQL 13+
   - db.t3.micro für Entwicklung
   - Security Group: Port 5432 für EC2

3. **Application Deployen**
   ```bash
   # EC2 verbinden
   ssh -i your-key.pem ubuntu@your-ec2-ip
   
   # Repository klonen und setup
   git clone <repository-url>
   cd handwerker-ai
   npm install
   npm run build
   
   # PM2 starten
   pm2 start dist/app.js --name handwerker-ai
   ```

#### ECS + RDS

1. **Docker Image zu ECR pushen**
   ```bash
   # ECR Repository erstellen
   aws ecr create-repository --repository-name handwerker-ai
   
   # Image taggen und pushen
   docker build -t handwerker-ai .
   docker tag handwerker-ai:latest <account>.dkr.ecr.<region>.amazonaws.com/handwerker-ai:latest
   docker push <account>.dkr.ecr.<region>.amazonaws.com/handwerker-ai:latest
   ```

2. **ECS Task Definition erstellen**
3. **ECS Service erstellen**
4. **Application Load Balancer konfigurieren**

### Google Cloud Platform

#### Compute Engine + Cloud SQL

1. **VM Instance erstellen**
   ```bash
   gcloud compute instances create handwerker-ai \
     --image-family=ubuntu-2004-lts \
     --image-project=ubuntu-os-cloud \
     --machine-type=e2-medium \
     --zone=europe-west1-a
   ```

2. **Cloud SQL PostgreSQL erstellen**
   ```bash
   gcloud sql instances create handwerker-ai-db \
     --database-version=POSTGRES_13 \
     --tier=db-f1-micro \
     --region=europe-west1
   ```

3. **Application Deployen**
   ```bash
   # VM verbinden
   gcloud compute ssh handwerker-ai --zone=europe-west1-a
   
   # Setup wie bei AWS
   ```

### DigitalOcean

#### Droplet + Managed Database

1. **Droplet erstellen**
   - Ubuntu 20.04
   - 2GB RAM, 1 CPU
   - SSH Key hinzufügen

2. **Managed PostgreSQL erstellen**
   - PostgreSQL 13
   - 1GB RAM, 1 CPU

3. **Application Deployen**
   ```bash
   # Droplet verbinden
   ssh root@your-droplet-ip
   
   # Setup wie bei anderen Cloud-Anbietern
   ```

## Kubernetes Deployment

### 1. Kubernetes Manifests

```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: handwerker-ai
```

```yaml
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: handwerker-ai-config
  namespace: handwerker-ai
data:
  NODE_ENV: "production"
  PORT: "3000"
  FEATURE_WHATSAPP_INTEGRATION: "true"
  FEATURE_AUTO_APPOINTMENTS: "true"
  FEATURE_PDF_OFFERS: "true"
```

```yaml
# k8s/secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: handwerker-ai-secrets
  namespace: handwerker-ai
type: Opaque
data:
  DATABASE_URL: <base64-encoded-database-url>
  JWT_SECRET: <base64-encoded-jwt-secret>
```

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: handwerker-ai
  namespace: handwerker-ai
spec:
  replicas: 3
  selector:
    matchLabels:
      app: handwerker-ai
  template:
    metadata:
      labels:
        app: handwerker-ai
    spec:
      containers:
      - name: handwerker-ai
        image: handwerker-ai:latest
        ports:
        - containerPort: 3000
        envFrom:
        - configMapRef:
            name: handwerker-ai-config
        - secretRef:
            name: handwerker-ai-secrets
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
```

```yaml
# k8s/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: handwerker-ai-service
  namespace: handwerker-ai
spec:
  selector:
    app: handwerker-ai
  ports:
  - port: 80
    targetPort: 3000
  type: LoadBalancer
```

### 2. Deployment

```bash
# Manifests anwenden
kubectl apply -f k8s/

# Status prüfen
kubectl get pods -n handwerker-ai
kubectl get services -n handwerker-ai

# Logs anzeigen
kubectl logs -f deployment/handwerker-ai -n handwerker-ai
```

## Monitoring und Logging

### 1. PM2 Monitoring

```bash
# PM2 Monitoring aktivieren
pm2 install pm2-server-monit

# Web-Interface starten
pm2 web
```

### 2. Logging

```bash
# Logs anzeigen
pm2 logs handwerker-ai

# Log-Rotation konfigurieren
pm2 install pm2-logrotate
```

### 3. Health Checks

```bash
# Health Check Endpoint
curl http://localhost:3000/health

# Automatische Health Checks
# Fügen Sie einen Cron-Job hinzu:
# */5 * * * * curl -f http://localhost:3000/health || systemctl restart handwerker-ai
```

## Backup und Recovery

### 1. Datenbank Backup

```bash
# Automatisches Backup
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump handwerker_ai > /backups/handwerker_ai_$DATE.sql

# Backup komprimieren
gzip /backups/handwerker_ai_$DATE.sql

# Alte Backups löschen (älter als 30 Tage)
find /backups -name "handwerker_ai_*.sql.gz" -mtime +30 -delete
```

### 2. Application Backup

```bash
# Uploads-Verzeichnis sichern
tar -czf /backups/uploads_$(date +%Y%m%d).tar.gz /opt/handwerker-ai/uploads/

# Konfigurationsdateien sichern
cp /opt/handwerker-ai/.env /backups/env_$(date +%Y%m%d).backup
```

## Security

### 1. Firewall

```bash
# UFW konfigurieren
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

### 2. SSL/TLS

```bash
# Let's Encrypt mit automatischer Erneuerung
sudo crontab -e
# Fügen Sie hinzu:
# 0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. Environment Variables

```bash
# Sichere .env Datei
JWT_SECRET=<strong-random-secret>
DATABASE_URL=postgresql://user:password@localhost:5432/handwerker_ai
# Keine sensiblen Daten in Git committen!
```

## Troubleshooting

### Häufige Probleme

1. **Port bereits in Verwendung**
   ```bash
   sudo lsof -i :3000
   sudo kill -9 <PID>
   ```

2. **Datenbankverbindung fehlgeschlagen**
   ```bash
   # PostgreSQL Status prüfen
   sudo systemctl status postgresql
   
   # Verbindung testen
   psql -h localhost -U handwerker -d handwerker_ai
   ```

3. **Nginx Fehler**
   ```bash
   # Nginx Konfiguration testen
   sudo nginx -t
   
   # Logs anzeigen
   sudo tail -f /var/log/nginx/error.log
   ```

4. **PM2 Probleme**
   ```bash
   # PM2 Status
   pm2 status
   
   # PM2 Logs
   pm2 logs handwerker-ai
   
   # PM2 Restart
   pm2 restart handwerker-ai
   ```

## Performance Optimierung

### 1. Nginx Caching

```nginx
# In nginx.conf hinzufügen
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 2. PM2 Cluster Mode

```bash
# Cluster Mode starten
pm2 start dist/app.js -i max --name handwerker-ai
```

### 3. Database Optimierung

```sql
-- Indizes hinzufügen
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_created_at ON tickets(created_at);
CREATE INDEX idx_customers_phone ON customers(phone);
```

## Updates und Wartung

### 1. Application Updates

```bash
# Code aktualisieren
git pull origin main
npm ci --production
npm run build

# PM2 Restart
pm2 restart handwerker-ai
```

### 2. Database Migrations

```bash
# Migrationen ausführen
npm run db:migrate

# Bei Breaking Changes
npm run db:reset
```

### 3. System Updates

```bash
# System aktualisieren
sudo apt update && sudo apt upgrade -y

# Node.js aktualisieren
sudo npm install -g n
sudo n stable
```

## Support

Bei Problemen:

1. Logs überprüfen
2. Health Check Endpoint testen
3. GitHub Issues erstellen
4. Dokumentation konsultieren
