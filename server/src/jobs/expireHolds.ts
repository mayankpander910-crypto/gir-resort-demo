import cron from 'node-cron';
import { expireStaleHolds } from '../services/bookingService';

export function startJobs() {
  // Every 5 minutes: release abandoned payment holds
  cron.schedule('*/5 * * * *', async () => {
    try {
      const n = await expireStaleHolds();
      if (n > 0) console.log(`[jobs] Expired ${n} stale booking hold(s)`);
    } catch (e) { console.error('[jobs] expireHolds failed', e); }
  });
}
