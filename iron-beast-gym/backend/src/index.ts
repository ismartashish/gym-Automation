import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { apiRateLimiter } from './middleware/rate-limit.middleware';
import { errorHandler } from './middleware/error.middleware';

import authRoutes from './routes/auth.routes';
import membersRoutes from './routes/members.routes';
import qrRoutes from './routes/qr.routes';
import attendanceRoutes from './routes/attendance.routes';
import paymentsRoutes from './routes/payments.routes';
import webhooksRoutes from './routes/webhooks.routes';
import offersRoutes from './routes/offers.routes';
import reportsRoutes from './routes/reports.routes';
import adminRoutes from './routes/admin.routes';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));

// Raw body required for Razorpay webhook signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhooksRoutes);

app.use(express.json({ limit: '10mb' }));
app.use('/api', apiRateLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', gym: env.GYM_NAME, mock_mode: env.MOCK_MODE });
});

app.use('/api/auth', authRoutes);
app.use('/api', membersRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api', paymentsRoutes);
app.use('/api/offers', offersRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api', adminRoutes);

app.use(errorHandler);

if (require.main === module) {
  app.listen(env.PORT, () => {
    console.log(`[IRON BEAST] Backend running on port ${env.PORT} (mock_mode=${env.MOCK_MODE})`);
  });
}
