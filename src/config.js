export const PORT = Number(process.env.PORT) || 3000;
export const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
export const CACHE_TTL_LIST = Number(process.env.CACHE_TTL_LIST) || 420;
export const CACHE_TTL_ITEM = Number(process.env.CACHE_TTL_ITEM) || 60;