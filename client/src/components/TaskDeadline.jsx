import { CalendarDays } from 'lucide-react';
import { formatTaskDeadline } from '../utils/taskDeadline';

const deadlineLabels = {
    overdue: { text: 'Overdue', color: 'bg-red-50 text-red-700' },
    today: { text: 'Due today', color: 'bg-amber-50 text-amber-800' },
};

export default function TaskDeadline({ deadline }) {
    if (!deadline.date) return <span className="text-sm text-slate-500">No due date</span>;

    const label = deadlineLabels[deadline.status];
    return (
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
            <CalendarDays size={16} aria-hidden="true" />
            <time dateTime={deadline.date}>{formatTaskDeadline(deadline.date)}</time>
            {label && (
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${label.color}`}>
                    {label.text}
                </span>
            )}
        </span>
    );
}
