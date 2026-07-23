import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
export const FASTAPI_INTERNAL_URL = process.env.FASTAPI_INTERNAL_URL || 'http://localhost:8000';
export const INTERNAL_TOKEN = process.env.INTERNAL_TOKEN || 'flagpoint_internal_secret_key';
