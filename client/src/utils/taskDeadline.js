import { differenceInCalendarDays, parseISO } from 'date-fns';

const deadlineFormatter = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
});

export function getTaskDeadline(task, today = new Date()) {
    const date = task.dueDate ? new Date(task.dueDate) : null;
    if (!date || Number.isNaN(date.getTime())) return { date: null, status: 'none' };

    // Date inputs are stored as UTC timestamps. Interpret the stored day as a local calendar day.
    const day = date.toISOString().slice(0, 10);
    const daysRemaining = differenceInCalendarDays(parseISO(day), today);
    let status = 'scheduled';
    if (task.status !== 'COMPLETED') {
        if (daysRemaining < 0) status = 'overdue';
        else if (daysRemaining === 0) status = 'today';
        else if (daysRemaining <= 7) status = 'upcoming';
    }

    return { date: day, status };
}

export function formatTaskDeadline(date) {
    return deadlineFormatter.format(new Date(date));
}
