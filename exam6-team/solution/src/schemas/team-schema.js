import { z } from 'zod';
import { text, pagination, intId } from './common-schema.js';

const role = z.enum(['LEAD', 'DEV', 'QA']);
const status = z.enum(['TODO', 'DOING', 'DONE']);
const email = z.string().trim().toLowerCase().pipe(z.email());

export const memberQuerySchema = z.strictObject({
    ...pagination(),
    namePrefix: text(50).optional(),
    emailDomain: text(50).optional(),
    excludeIds: z.string().transform(s => s.split(',')).pipe(z.array(intId)).optional(),
    excludeRole: role.optional(),
});

export const relationQuerySchema = z.strictObject({
    ...pagination(),
    anyTask: status.optional(),
    allTasks: status.optional(),
    noTask: status.optional(),
    team: text(50).optional(),
    notTeam: text(50).optional(),
});

const memberFields = {
    name: text(100),
    role,
    salary: z.number().min(0).max(9_999_999),
    teamId: z.number().int().positive().optional(),
};
export const memberCreateSchema = z.strictObject({ email, ...memberFields });
export const memberUpsertSchema = z.strictObject(memberFields);
export const emailParamsSchema = z.strictObject({ email });

export const tasksCreateSchema = z.strictObject({
    tasks: z.array(z.strictObject({
        title: text(150),
        points: z.number().int().min(1).max(20),
        status: status.default('TODO'),
    })).min(1).max(10),
});
export const taskDeleteQuerySchema = z.strictObject({ status: status.optional() });
export const salaryQuerySchema = z.strictObject({ teamId: intId.optional() });
