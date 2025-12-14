import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import cron from 'node-cron';

import authRoutes from './routes/auth';
import abayaRoutes from './routes/abayas';
import userRoutes from './routes/users';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import reviewRoutes from './routes/reviews';
import friendRoutes from './routes/friends';
import behaviorRoutes from './routes/behavior';
import adminRoutes from './routes/admin';
import reportRoutes from './routes/reports';
import giftRoutes from './routes/gifts';
import checkoutRoutes from './routes/checkout';
import { calculateBadges } from './services/badgeService';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/abayas', abayaRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/behavior', behaviorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/gifts', giftRoutes);
app.use('/api/checkout', checkoutRoutes);

cron.schedule('0 3 * * *', async () => {
  console.log('Running daily badge calculation...');
  try {
    await calculateBadges();
    console.log('Badge calculation completed');
  } catch (error) {
    console.error('Badge calculation failed:', error);
  }
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
