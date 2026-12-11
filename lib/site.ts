const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE = host ? `https://${host}` : "http://localhost:3000";
export const REPO = "https://github.com/SALI-546/canary";
