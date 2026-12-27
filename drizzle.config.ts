import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { resolveDatabaseTarget } from './src/lib/db/target';

config({ path: '.env' });

// console.log('TURSO_DATABASE_URL:', process.env.TURSO_DATABASE_URL);
// console.log('TURSO_AUTH_TOKEN:', process.env.TURSO_AUTH_TOKEN ? 'Set' : 'Not Set');

const target = resolveDatabaseTarget(process.env);

export default defineConfig({
	schema: './src/lib/db/schema.ts',
	out: './drizzle',
	dialect: 'sqlite', // Use sqlite dialect for file-based db
	dbCredentials: {
		url: target.kind === 'local' ? `file:${target.path}` : target.url,
		...(target.kind === 'turso' ? { authToken: target.authToken } : {})
	}
});
