import { allLessons } from '../src/lib/db/seeds/index.ts';

type Lesson = (typeof allLessons)[number];

const byModule = new Map<string, Lesson[]>();
const byType = new Map<string, number>();
const byConfig = new Map<string, string[]>();

for (const lesson of allLessons) {
	const moduleLessons = byModule.get(lesson.moduleId) ?? [];
	moduleLessons.push(lesson);
	byModule.set(lesson.moduleId, moduleLessons);
	byType.set(lesson.lessonType, (byType.get(lesson.lessonType) ?? 0) + 1);
	const config = JSON.stringify(lesson.config ?? null);
	const key = `${lesson.lessonType}:${config}`;
	const configLessons = byConfig.get(key) ?? [];
	configLessons.push(lesson.id);
	byConfig.set(key, configLessons);
}

console.log(`Lessons: ${allLessons.length}`);
console.log('\nBy lesson type');
for (const [type, count] of [...byType].sort((a, b) => b[1] - a[1])) {
	console.log(`  ${type.padEnd(20)} ${count}`);
}

console.log('\nBy module');
for (const [moduleId, lessons] of byModule) {
	const enabled = lessons.filter((lesson) => lesson.enabled).length;
	const types = [...new Set(lessons.map((lesson) => lesson.lessonType))].join(', ');
	console.log(`  ${moduleId.padEnd(10)} ${enabled}/${lessons.length} enabled  ${types}`);
}

const disabled = allLessons.filter((lesson) => !lesson.enabled).map((lesson) => lesson.id);
console.log(`\nDisabled lessons (${disabled.length})`);
for (const id of disabled) console.log(`  ${id}`);

const duplicates = [...byConfig.values()].filter((ids) => ids.length > 1);
console.log(`\nExact duplicate type/config groups: ${duplicates.length}`);
for (const ids of duplicates) console.log(`  ${ids.join(', ')}`);
