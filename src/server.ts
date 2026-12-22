import 'dotenv/config';
import express from 'express';
import { authenticate } from './middlewares/authMiddleware';
import { cors } from './middlewares/webClient';
import authRoutes from './routes/authRoutes';
import bookingRoutes from './routes/bookingRoutes';
import destinationRoutes from './routes/destinationRoutes';
import expenseRoutes from './routes/expenseRoutes';
import inviteRoutes from './routes/inviteRoutes';
import itineraryRoutes from './routes/itineraryRoutes';
import pollRoutes from './routes/pollRoutes';
import supportRoutes from './routes/supportRoutes';
import tripRoutes from './routes/tripRoutes';
import { attachRealtime } from './realtime/hub';
import userRoutes from './routes/userRoutes';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors);
app.use(express.json());

app.use('/api/auth', authRoutes);

app.use(authenticate);

app.use('/api/users', userRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/itinerary', itineraryRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/support', supportRoutes);

// Malformed JSON bodies (and any error a route didn't handle) answer in JSON,
// not Express's default HTML page with a stack trace.
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }
  console.error(err);
  res.status(err?.status && err.status < 500 ? err.status : 500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
attachRealtime(server);

export default app;
