import Razorpay from 'razorpay';
import { env } from './env';

export function getRazorpay(): Razorpay | null {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) return null;
  return new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret });
}
