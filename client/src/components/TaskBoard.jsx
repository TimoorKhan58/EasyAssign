import { useState } from 'react';
import TaskCard from './TaskCard';
import api from '../services/api';
import { getTaskStatus, taskStatuses } from '../utils/taskStatus';

function BoardCard({ task, taskSearch, onMove }) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function move(status) {
        setSaving(true);
        setError('');
        try {
            const { data } = await api.put(`/tasks/${task.id}`, { status });
            onMove(data);
        } catch (error) {
            setError(error.response?.data?.message || 'Could not move this task. Try again.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <li>
            <TaskCard task={task} taskSearch={taskSearch} compact />
            <div className="mt-2">
                <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
                    <span>{saving ? 'Moving…' : 'Move to'}</span>
                    <select
                        aria-label={`Move ${task.title}`}
                        className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-60"
                        value={task.status}
                        disabled={saving}
                        onChange={event => move(event.target.value)}
                    >
                        {!getTaskStatus(task.status) && <option value={task.status}>{task.status}</option>}
                        {taskStatuses.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
                    </select>
                </label>
                {error && <p className="mt-2 text-sm text-rose-700" role="alert">{error}</p>}
            </div>
        </li>
    );
}

export default function TaskBoard({ tasks, taskSearch, onMove }) {
    const [announcement, setAnnouncement] = useState('');
    const columns = taskStatuses.map(status => ({
        ...status,
        tasks: tasks.filter(task => task.status === status.value),
    }));
    const otherTasks = tasks.filter(task => !getTaskStatus(task.status));
    if (otherTasks.length) {
        columns.push({ value: 'other', label: 'Other status', dot: 'bg-slate-500', tasks: otherTasks });
    }

    function completeMove(task) {
        onMove(task);
        setAnnouncement(`${task.title} moved to ${getTaskStatus(task.status)?.label ?? task.status}.`);
    }

    return (
        <div>
            <p className="sr-only" role="status">{announcement}</p>
            <div className="grid items-start gap-4 lg:grid-cols-3">
                {columns.map(column => (
                    <section
                        key={column.value}
                        aria-label={column.label}
                        className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3"
                    >
                        <header className="mb-3 flex items-center justify-between gap-2 px-1 pt-1">
                            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                                {column.label}
                            </h3>
                            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                                {column.tasks.length}
                            </span>
                        </header>
                        {column.tasks.length ? (
                            <ul className="space-y-4">
                                {column.tasks.map(task => (
                                    <BoardCard key={task.id} task={task} taskSearch={taskSearch} onMove={completeMove} />
                                ))}
                            </ul>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                                No tasks in this column
                            </p>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}
