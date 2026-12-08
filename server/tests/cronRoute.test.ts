import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
vi.mock('../src/config/db', () => ({ prisma: {} }));
import app from '../src/index';

describe('scheduled booking hold cleanup', () => {
  it('rejects calls without the configured bearer secret', async () => {
    const response = await request(app).get('/api/v1/internal/expire-holds');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
