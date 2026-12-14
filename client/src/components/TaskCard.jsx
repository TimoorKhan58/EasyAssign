import { Link } from 'react-router-dom';
import TaskDeadline from './TaskDeadline';
import { getTaskStatus } from '../utils/taskStatus';

const priorityColors = {
    HIGH: 'bg-rose-50 text-rose-700',
    MEDIUM: 'bg-amber-50 text-amber-800',
    LOW: 'bg-emerald-50 text-emerald-700',
};

export default function TaskCard({ task, taskSearch, compact = false }) {
    const status = getTaskStatus(task.status);
    const assignees = task.assignees ?? [];
    const names = assignees.map(person => person.name).join(', ');

    return (
        <Link
            to={`/tasks/${task.id}`}
            state={{ taskSearch }}
            className={`flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-brand-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 ${compact ? 'p-4' : 'h-full p-5'}`}
        >
            <div className="mb-3 flex items-start justify-between gap-2">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${priorityColors[task.priority] ?? 'bg-slate-100 text-slate-700'}`}>
                    {task.priority}
                </span>
                {!compact && <span className="text-xs text-slate-500">{new Date(task.createdAt).toLocaleDateString()}</span>}
            </div>
            <h3 className={`mb-2 break-words font-semibold text-slate-900 ${compact ? 'text-base' : 'text-lg'}`}>{task.title}</h3>
            <p className={`mb-4 flex-1 break-words text-sm text-slate-600 ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>{task.description}</p>
            <div className="mb-3"><TaskDeadline deadline={task.deadline} /></div>
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span title={names} className="min-w-0 truncate text-xs font-medium text-slate-600">{names || 'Unassigned'}</span>
                {(!compact || !status) && (
                    <span className={`shrink-0 rounded px-2 py-1 text-xs font-semibold ${status?.badge ?? 'bg-slate-100 text-slate-700'}`}>
                        {status?.label ?? task.status}
                    </span>
                )}
            </div>
        </Link>
    );
}
