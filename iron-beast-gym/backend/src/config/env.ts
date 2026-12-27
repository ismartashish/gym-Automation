import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5001', 10),
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  BACKEND_URL: process.env.BACKEND_URL || 'http://localhost:5000',
  MOCK_MODE: process.env.MOCK_MODE !== 'false',

  GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID || '',
  GOOGLE_SERVICE_ACCOUNT_JSON: process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '',
  GOOGLE_DRIVE_ROOT_FOLDER_ID: process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || '',

  GYM_NAME: process.env.GYM_NAME || 'IRON BEAST Fitness & Gym',
  GYM_LAT: parseFloat(process.env.GYM_LAT || '21.7787802'),
  GYM_LNG: parseFloat(process.env.GYM_LNG || '87.7458968'),
  GYM_TIMEZONE: process.env.GYM_TIMEZONE || 'Asia/Kolkata',
  GEOFENCE_RADIUS_METERS: parseFloat(process.env.GEOFENCE_RADIUS_METERS || '100'),
  GPS_MAX_ACCURACY_METERS: parseFloat(process.env.GPS_MAX_ACCURACY_METERS || '60'),
  QR_TTL_SECONDS: parseInt(process.env.QR_TTL_SECONDS || '45', 10),

  JWT_SECRET: process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production',
  JOB_SECRET: process.env.JOB_SECRET || 'dev-job-secret-change-in-production',

  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',

  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  WHATSAPP_BUSINESS_ACCOUNT_ID: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '',
  WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || '',
  WHATSAPP_API_VERSION: process.env.WHATSAPP_API_VERSION || 'v20.0',

  SELFIE_PROVIDER: process.env.SELFIE_PROVIDER || 'mock',
  SELFIE_PROVIDER_API_KEY: process.env.SELFIE_PROVIDER_API_KEY || '',
  SELFIE_PROVIDER_BASE_URL: process.env.SELFIE_PROVIDER_BASE_URL || '',
};
