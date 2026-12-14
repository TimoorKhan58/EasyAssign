const { randomUUID } = require('node:crypto');
const { z } = require('zod');
const prisma = require('../utils/prisma');

const status = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']);
const assigneeIds = z.array(z.string().min(1)).transform(ids => [...new Set(ids)]);
const schedule = z.union([z.iso.date(), z.iso.datetime({ offset: true })])
    .nullable()
    .transform(value => value === null ? null : new Date(value));
const taskFields = z.object({
    title: z.string().trim().min(1, 'Enter a task title.'),
    description: z.string().trim().min(1, 'Enter a task description.'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    dueDate: schedule,
    assigneeIds
});
const creation = taskFields.partial({ priority: true, dueDate: true, assigneeIds: true });
const adminUpdate = taskFields.extend({ status }).partial().strict();
const staffUpdate = z.strictObject({ status });
const commentInput = z.object({ content: z.string().trim().min(1, 'Enter a comment.') });

const person = { id: true, name: true };
const taskSummary = { assignees: { select: person } };
const commentAuthor = { user: { select: person } };
const taskDetails = {
    ...taskSummary,
    comments: { include: commentAuthor, orderBy: { createdAt: 'asc' } }
};

function taskScope(user) {
    return user.role === 'ADMIN' ? {} : { assignees: { some: { id: user.id } } };
}

function parseBody(schema, req, res) {
    const parsed = schema.safeParse(req.body);
    if (parsed.success) return parsed.data;

    res.status(400).json({ message: parsed.error.issues[0].message });
    return null;
}

function databaseError(res, error, missingMessage = 'Task not found.') {
    if (error.code === 'P2025') return res.status(404).json({ message: missingMessage });
    if (error.code === 'P2018') return res.status(400).json({ message: 'An assignee no longer exists.' });
    console.error('Task operation failed', error);
    return res.status(500).json({ message: 'Could not complete the task operation.' });
}

const createTask = async (req, res) => {
    const input = parseBody(creation, req, res);
    if (!input) return;

    const { assigneeIds = [], ...fields } = input;
    try {
        const task = await prisma.task.create({
            data: {
                ...fields,
                assignees: { connect: assigneeIds.map(id => ({ id })) }
            },
            include: taskSummary
        });
        res.json(task);
    } catch (error) {
        databaseError(res, error, 'An assignee no longer exists.');
    }
};

const getTasks = async (req, res) => {
    try {
        const tasks = await prisma.task.findMany({
            where: taskScope(req.user),
            include: taskSummary,
            orderBy: { createdAt: 'desc' }
        });
        res.json(tasks);
    } catch (error) {
        databaseError(res, error);
    }
};

const getTask = async (req, res) => {
    try {
        const task = await prisma.task.findUnique({
            where: { id: req.params.id, ...taskScope(req.user) },
            include: taskDetails
        });
        if (!task) return res.status(404).json({ message: 'Task not found.' });
        res.json(task);
    } catch (error) {
        databaseError(res, error);
    }
};

const updateTask = async (req, res) => {
    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && Object.keys(req.body ?? {}).some(field => field !== 'status')) {
        return res.status(403).json({ message: 'Staff can only update task status.' });
    }

    const input = parseBody(isAdmin ? adminUpdate : staffUpdate, req, res);
    if (!input) return;

    const { assigneeIds, ...fields } = input;
    const data = { ...fields };
    if (assigneeIds !== undefined) {
        data.assignees = { set: assigneeIds.map(id => ({ id })) };
    }

    try {
        const task = await prisma.task.update({
            where: { id: req.params.id, ...taskScope(req.user) },
            data,
            include: taskSummary
        });
        res.json(task);
    } catch (error) {
        databaseError(res, error, assigneeIds === undefined ? 'Task not found.' : 'The task or an assignee no longer exists.');
    }
};

const addComment = async (req, res) => {
    const input = parseBody(commentInput, req, res);
    if (!input) return;

    const commentId = randomUUID();
    try {
        // Use the same assignment constraint for the task lookup and the nested write.
        const task = await prisma.task.update({
            where: { id: req.params.id, ...taskScope(req.user) },
            data: {
                comments: {
                    create: { id: commentId, content: input.content, userId: req.user.id }
                }
            },
            select: { comments: { where: { id: commentId }, include: commentAuthor } }
        });
        res.json(task.comments[0]);
    } catch (error) {
        databaseError(res, error);
    }
};

module.exports = { createTask, getTasks, getTask, updateTask, addComment };
