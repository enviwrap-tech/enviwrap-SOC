import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { ENV } from './config/env.js';
import { db } from './shared/mockDb.js';
import { bootstrapPostgresEnterprise } from './shared/postgresDb.js';
import { authRouter } from './modules/auth/authRouter.js';
import { programmeRouter } from './modules/programmes/programmeRouter.js';
import { farmerRouter } from './modules/farmers/farmerRouter.js';
import { plotRouter } from './modules/plots/plotRouter.js';
import { agricultureRouter } from './modules/agriculture/agricultureRouter.js';
import { socRouter } from './modules/soc/socRouter.js';
import { dairyRouter } from './modules/dairy/dairyRouter.js';
import { biomassRouter } from './modules/biomass/biomassRouter.js';
import { reviewRouter } from './modules/review/reviewRouter.js';
import { reportRouter } from './modules/reports/reportRouter.js';
import { evidenceRouter } from './modules/evidence/evidenceRouter.js';
import { databaseRouter } from './modules/database/databaseRouter.js';
import { geofenceAiRouter } from './modules/verification/geofenceAiRouter.js';
import { remoteSensingRouter } from './modules/remoteSensing/remoteSensingRouter.js';
import { pattaChittaRouter } from './modules/pattaChitta/pattaChittaRouter.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static uploads directory for photos and document reports
const uploadsPath = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'enviwrap-api',
    version: '1.0.0',
    database: {
      type: 'Persistent File-Backed Relational Engine',
      path: 'database/enviwrap-enterprise.db.json',
      status: 'CONNECTED',
      organisationsCount: db.organisations.length,
      usersCount: db.users.length,
      farmersCount: db.farmers.length,
      plotsCount: db.plots.length
    }
  });
});

// Modular Routes
app.use('/api/auth', authRouter);
app.use('/api/programmes', programmeRouter);
app.use('/api/farmers', farmerRouter);
app.use('/api/plots', plotRouter);
app.use('/api/agriculture', agricultureRouter);
app.use('/api/soil-carbon', socRouter);
app.use('/api/dairy', dairyRouter);
app.use('/api/biomass', biomassRouter);
app.use('/api/review', reviewRouter);
app.use('/api/reports', reportRouter);
app.use('/api/evidence', evidenceRouter);
app.use('/api/database', databaseRouter);
app.use('/api/verification', geofenceAiRouter);
app.use('/api/remote-sensing', remoteSensingRouter);
app.use('/api/patta-chitta', pattaChittaRouter);

// Audit Trail & Platform Settings Endpoints
app.get('/api/audit-events', (req, res) => {
  res.json(db.auditEvents);
});

app.get('/api/users', (req, res) => {
  res.json(db.users);
});

app.post('/api/users', (req, res) => {
  const { email, firstName, lastName, role, orgId = 'org-heritage-foods' } = req.body;
  if (!email || !firstName || !role) {
    return res.status(400).json({ error: 'email, firstName, and role are required' });
  }
  const newUser = {
    id: `usr-${Date.now()}`,
    orgId,
    email,
    firstName,
    lastName: lastName || '',
    role,
    status: 'ACTIVE' as const,
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  db.logAuditEvent({
    userId: 'usr-admin',
    userEmail: 'admin@enviwrap.com',
    userRole: 'SUPER_ADMIN',
    action: 'USER_CREATED',
    entityType: 'USER',
    entityId: newUser.id,
    organisationId: orgId,
    details: { email, role }
  });
  db.persist();
  res.status(201).json(newUser);
});

app.get('/api/organisations', (req, res) => {
  res.json(db.organisations);
});

app.get('/api/permissions', (req, res) => {
  res.json(db.permissions);
});

// Serve built Vite/React frontend static assets & SPA fallback (Hostinger / unified Node.js hosting)
const frontendDistCandidates = [
  path.resolve(process.cwd(), 'apps/web/dist'),
  path.resolve(__dirname, '../../../apps/web/dist'),
  path.resolve(__dirname, 'dist')
];
const frontendDistPath = frontendDistCandidates.find((dir) =>
  fs.existsSync(path.join(dir, 'index.html'))
);

if (frontendDistPath) {
  app.use(express.static(frontendDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal server error occurred' });
});

export { app };

if (!process.env.VERCEL && process.env.NODE_ENV?.trim() !== 'test') {
  bootstrapPostgresEnterprise().catch(() => {});
  app.listen(ENV.PORT, () => {
    console.log(`🚀 ENVIWRAP API Service running on http://localhost:${ENV.PORT}`);
  });
}

