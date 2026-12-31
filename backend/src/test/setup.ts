// Test environment: config/database.ts refuses to start without Supabase
// variables, so provide dummies before any service module is imported.
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'test-service-key';
