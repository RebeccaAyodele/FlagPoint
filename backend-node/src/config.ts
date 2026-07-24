import dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  port: number;
  fastapiInternalUrl: string;
  internalToken: string;
  nodeEnv: string;
}

function loadConfig(): AppConfig {
  const fastapiInternalUrl = process.env.FASTAPI_INTERNAL_URL;
  const internalToken = process.env.INTERNAL_TOKEN;

  if (!fastapiInternalUrl) {
    throw new Error('[Config] FASTAPI_INTERNAL_URL is required. Check your .env file.');
  }

  if (!internalToken) {
    throw new Error('[Config] INTERNAL_TOKEN is required. Check your .env file.');
  }

  return {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 4000,
    fastapiInternalUrl,
    internalToken,
    nodeEnv: process.env.NODE_ENV ?? 'development',
  };
}

export const config: AppConfig = loadConfig();
