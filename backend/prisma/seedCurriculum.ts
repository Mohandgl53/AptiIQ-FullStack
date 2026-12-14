import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, TopicLinkType, TopicPriority } from '@prisma/client';
import { prisma } from '../src/config/database.js';

type SyllabusTopic = {
  key: string;
  name: string;
  description: string | null;
  priority: TopicPriority;
  orderIndex: number;
  isOptional: boolean;
  aliases: string[];
};
type SyllabusUnit = { key: string; name: string; description: string | null; orderIndex: number; topics: SyllabusTopic[] };
type TopicPath = { domainKey: string; unitKey: string; topicKey: string };
type Syllabus = {
  version: number;
  domains: Array<{ key: string; subjectName: string; displayName: string; description: string; orderIndex: number; units: SyllabusUnit[] }>;
  links: Array<{ from: TopicPath; to: TopicPath; linkType: TopicLinkType }>;
};

const syllabusPath = resolve(process.cwd(), 'prisma/curriculumSyllabus.json');
const syllabus = JSON.parse(await readFile(syllabusPath, 'utf8')) as Syllabus;
const apply = process.argv.includes('--apply');
const allowedArgs = new Set(['--apply', '--dry-run']);
if (process.argv.slice(2).some((arg) => !allowedArgs.has(arg))) throw new Error('Use only --dry-run or --apply.');
if (apply && process.env.CURRICULUM_SEED_CONFIRM !== '1') {
  throw new Error('Seed writes require --apply and CURRICULUM_SEED_CONFIRM=1.');
}
if (apply) {
  const targetDatabase = decodeURIComponent(new URL(process.env.DATABASE_URL || '').pathname.slice(1));
  if (!targetDatabase || process.env.CURRICULUM_SEED_TARGET_DATABASE !== targetDatabase) {
    throw new Error('Seed writes also require CURRICULUM_SEED_TARGET_DATABASE to exactly match the DATABASE_URL database name.');
  }
}

const validateSyllabus = () => {
  const domainKeys = new Set<string>();
  const paths = new Set<string>();
  for (const domain of syllabus.domains) {
    if (domainKeys.has(domain.key)) throw new Error(`Duplicate Domain key: ${domain.key}`);
    domainKeys.add(domain.key);
    const unitKeys = new Set<string>();
    for (const unit of domain.units) {
      if (unitKeys.has(unit.key)) throw new Error(`Duplicate Unit key: ${domain.key}/${unit.key}`);
      unitKeys.add(unit.key);
      const topicKeys = new Set<string>();
      for (const topic of unit.topics) {
        if (topicKeys.has(topic.key)) throw new Error(`Duplicate Topic key: ${domain.key}/${unit.key}/${topic.key}`);
        topicKeys.add(topic.key);
        paths.add(`${domain.key}/${unit.key}/${topic.key}`);
        if (!Object.values(TopicPriority).includes(topic.priority)) throw new Error(`Invalid priority at ${domain.key}/${unit.key}/${topic.key}`);
      }
    }
  }
  for (const link of syllabus.links) {
    if (!paths.has(`${link.from.domainKey}/${link.from.unitKey}/${link.from.topicKey}`)) throw new Error('Cross-link source does not resolve.');
    if (!paths.has(`${link.to.domainKey}/${link.to.unitKey}/${link.to.topicKey}`)) throw new Error('Cross-link target does not resolve.');
  }
};

validateSyllabus();

const plan = async (tx: Prisma.TransactionClient) => {
  const expectedNames = syllabus.domains.map((domain) => domain.subjectName);
  const subjects = await tx.subject.findMany({ where: { name: { in: expectedNames } }, select: { id: true, name: true, curriculumKey: true, displayName: true } });
  const byName = new Map(subjects.map((subject) => [subject.name, subject]));
  for (const domain of syllabus.domains) {
    if (!byName.has(domain.subjectName)) throw new Error(`Expected existing Subject “${domain.subjectName}” was not found. No rows were written.`);
    const existing = byName.get(domain.subjectName)!;
    if (existing.curriculumKey && existing.curriculumKey !== domain.key) throw new Error(`Subject “${domain.subjectName}” already has another curriculum key.`);
  }
  const [unitCount, topicCount, aliasCount, linkCount, chapterMapCount] = await Promise.all([
    tx.curriculumUnit.count(), tx.topic.count(), tx.topicAlias.count(), tx.topicLink.count(), tx.chapterTopic.count(),
  ]);
  return { subjects: syllabus.domains.map((domain) => byName.get(domain.subjectName)!), unitCount, topicCount, aliasCount, linkCount, chapterMapCount };
};

const applySyllabus = async (tx: Prisma.TransactionClient, subjectRows: Awaited<ReturnType<typeof plan>>['subjects']) => {
  const subjectsByKey = new Map<string, string>();
  for (const domain of syllabus.domains) {
    const subject = subjectRows.find((candidate) => candidate.name === domain.subjectName)!;
    await tx.subject.update({ where: { id: subject.id }, data: { curriculumKey: domain.key, displayName: domain.displayName } });
    subjectsByKey.set(domain.key, subject.id);
  }

  const topicIds = new Map<string, string>();
  for (const domain of syllabus.domains) {
    const subjectId = subjectsByKey.get(domain.key)!;
    for (const unit of domain.units) {
      const unitRow = await tx.curriculumUnit.upsert({
        where: { subjectId_key: { subjectId, key: unit.key } },
        create: { subjectId, key: unit.key, name: unit.name, description: unit.description, orderIndex: unit.orderIndex },
        update: { name: unit.name, description: unit.description, orderIndex: unit.orderIndex, isActive: true },
      });
      for (const topic of unit.topics) {
        const topicRow = await tx.topic.upsert({
          where: { unitId_key: { unitId: unitRow.id, key: topic.key } },
          create: {
            unitId: unitRow.id, key: topic.key, name: topic.name, description: topic.description,
            priority: topic.priority, orderIndex: topic.orderIndex, isOptional: topic.isOptional,
          },
          update: {
            name: topic.name, description: topic.description, priority: topic.priority,
            orderIndex: topic.orderIndex, isOptional: topic.isOptional, isActive: true,
          },
        });
        topicIds.set(`${domain.key}/${unit.key}/${topic.key}`, topicRow.id);
        for (const alias of topic.aliases) {
          await tx.topicAlias.upsert({
            where: { topicId_alias: { topicId: topicRow.id, alias } },
            create: { topicId: topicRow.id, alias },
            update: {},
          });
        }
      }
    }
  }

  for (const link of syllabus.links) {
    const fromTopicId = topicIds.get(`${link.from.domainKey}/${link.from.unitKey}/${link.from.topicKey}`);
    const toTopicId = topicIds.get(`${link.to.domainKey}/${link.to.unitKey}/${link.to.topicKey}`);
    if (!fromTopicId || !toTopicId || fromTopicId === toTopicId) throw new Error('Cross-link IDs do not resolve to distinct Topics.');
    await tx.topicLink.upsert({
      where: { fromTopicId_toTopicId_linkType: { fromTopicId, toTopicId, linkType: link.linkType } },
      create: { fromTopicId, toTopicId, linkType: link.linkType },
      update: {},
    });
  }
};

try {
  const result = await prisma.$transaction(async (tx) => {
    const current = await plan(tx);
    if (apply) await applySyllabus(tx, current.subjects);
    return current;
  }, { timeout: 120_000 });

  const summary = {
    mode: apply ? 'APPLIED' : 'DRY_RUN',
    version: syllabus.version,
    domains: syllabus.domains.length,
    units: syllabus.domains.reduce((sum, domain) => sum + domain.units.length, 0),
    topics: syllabus.domains.reduce((sum, domain) => sum + domain.units.reduce((unitSum, unit) => unitSum + unit.topics.length, 0), 0),
    aliases: syllabus.domains.reduce((sum, domain) => sum + domain.units.reduce((unitSum, unit) => unitSum + unit.topics.reduce((topicSum, topic) => topicSum + topic.aliases.length, 0), 0), 0),
    crossLinks: syllabus.links.length,
    subjects: result.subjects.map(({ id, name }) => ({ id, name })),
    existingBefore: { units: result.unitCount, topics: result.topicCount, aliases: result.aliasCount, links: result.linkCount, chapterTopicMappings: result.chapterMapCount },
    chapterTopicMappingsCreated: 0,
    contentRecordsImported: 0,
  };
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await prisma.$disconnect();
}
