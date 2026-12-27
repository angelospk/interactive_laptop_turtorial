import 'dotenv/config';
import { drizzle as drizzleSQLite } from 'drizzle-orm/better-sqlite3';
import { drizzle as drizzleLibSQL } from 'drizzle-orm/libsql';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import Database from 'better-sqlite3';
import { createClient } from '@libsql/client';
import * as schema from './schema';
import { resolveDatabaseTarget } from './target';

const target = resolveDatabaseTarget(process.env);
let dbInstance: Database.Database | ReturnType<typeof createClient>;

if (target.kind === 'turso') {
	dbInstance = createClient({ url: target.url, authToken: target.authToken });
} else {
	dbInstance = new Database(target.path);
}

// Determine which drizzle function to use and create db.
// Both drivers share the same SQLite query API; the driver union confuses
// TypeScript's overload resolution (e.g. `.select(fields)` looks like a 0-arg
// call), so we expose a single unified BaseSQLiteDatabase type. Consumers always
// `await` queries, matching the async result kind.
export const db = (dbInstance instanceof Database
	? drizzleSQLite(dbInstance, { schema })
	: drizzleLibSQL(dbInstance, { schema })) as unknown as BaseSQLiteDatabase<
	'async',
	unknown,
	typeof schema
>;

/** A write query that can be executed with `.run()` inside `runAtomic`. */
export type AtomicOp = { run(): unknown };

/**
 * Runs a group of writes atomically in one transaction.
 *
 * The local better-sqlite3 driver's transaction wrapper only accepts a
 * synchronous callback (it throws if the callback returns a promise), while
 * the libsql driver is async. Callers build their queries from `tx` and this
 * helper executes them with the right awaiting for the active driver.
 */
export async function runAtomic(build: (tx: typeof db) => AtomicOp[]): Promise<void> {
	if (dbInstance instanceof Database) {
		const syncDb = db as unknown as {
			transaction: (fn: (tx: typeof db) => void) => void;
		};
		syncDb.transaction((tx) => {
			for (const op of build(tx)) op.run();
		});
		return;
	}
	await db.transaction(async (tx) => {
		for (const op of build(tx)) await op.run();
	});
}

export {
	modules,
	users,
	lessons,
	userProgress,
	lessonViews,
	type Module,
	type NewModule,
	type User,
	type NewUser,
	type Lesson,
	type NewLesson,
	type UserProgress,
	type NewUserProgress,
	type LessonView,
	type NewLessonView
} from './schema';
