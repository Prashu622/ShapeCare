import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import admissionRoutes from './routes/admission.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import authRoutes from './routes/auth.routes.js';
import bedRoutes from './routes/bed.routes.js';
import billRoutes from './routes/bill.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import patientRoutes from './routes/patient.routes.js';

const app = express();

// Render/Railway/Vercel sit behind a proxy; needed so rate-limiting sees the real client IP.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    // Only the configured frontend(s) may call the API from a browser. Requests with no
    // Origin header (curl, Postman, health checks) are allowed.
    origin: (origin, cb) => (!origin || env.clientUrls.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(morgan(env.isProd ? 'combined' : 'dev'));

app.get('/', (_req, res) => res.json({ name: 'SHAPECARE API', status: 'running' }));
app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/beds', bedRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/bills', billRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
