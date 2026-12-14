import { startTransition, useCallback, useEffect, useOptimistic, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Columns3, Grid2X2, Plus, Search } from 'lucide-react';
import { useAuth } from '../context/auth';
import api from '../services/api';
import TaskBoard from '../components/TaskBoard';
import TaskCard from '../components/TaskCard';
import TaskEditor from '../components/TaskEditor';
import { getTaskDeadline } from '../utils/taskDeadline';
import { taskStatuses } from '../utils/taskStatus';

const controlClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500';
const selectOptions = {
    priority: [['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High']],
    deadline: [['overdue', 'Overdue'], ['today', 'Due today'], ['upcoming', 'Next 7 days'], ['none', 'No due date']],
    sort: [['deadline', 'Earliest due date']],
};

function Filter({ name, label, value, defaultLabel, options, setFilter }) {
    const id = `task-filter-${name}`;
    return (
        <div className="min-w-0">
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
            <select id={id} className={controlClass} value={value} onChange={event => setFilter(name, event.target.value)}>
                <option value="">{defaultLabel}</option>
                {options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
            </select>
        </div>
    );
}

function Tasks() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const [urlParams, setUrlParams] = useSearchParams();
    const [searchParams, showSearchParams] = useOptimistic(urlParams);
    const query = searchParams.get('q') ?? '';
    const status = searchParams.get('status') ?? '';
    const priority = searchParams.get('priority') ?? '';
    const deadline = searchParams.get('deadline') ?? '';
    const assignee = isAdmin ? searchParams.get('assignee') ?? '' : '';
    const sort = searchParams.get('sort') ?? '';
    const isBoard = searchParams.get('view') === 'board';
    const hasFilters = Boolean(query || status || priority || deadline || assignee || sort);
    const taskSearch = searchParams.toString();

    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [editorOpen, setEditorOpen] = useState(false);

    const fetchTasks = useCallback(async signal => {
        setLoading(true);
        setLoadFailed(false);
        try {
            const { data } = await api.get('/tasks', { signal });
            setTasks(data);
        } catch {
            if (!signal?.aborted) setLoadFailed(true);
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        fetchTasks(controller.signal);
        return () => controller.abort();
    }, [fetchTasks]);

    function updateFilters(next, replace = false) {
        startTransition(() => {
            showSearchParams(next);
            setUrlParams(next, { replace });
        });
    }

    function setFilter(key, value) {
        // The URL may already have changed while the router renders the previous filters.
        const next = new URLSearchParams(window.location.search);
        if (value) next.set(key, value);
        else next.delete(key);
        updateFilters(next, key === 'q');
    }

    const today = new Date();
    const searchTerm = query.trim().toLowerCase();
    const assigneeOptions = new Map();
    for (const task of tasks) {
        for (const person of task.assignees ?? []) assigneeOptions.set(person.id, person.name);
    }
    const people = [...assigneeOptions.entries()].sort((a, b) => a[1].localeCompare(b[1]));
    if (assignee && assignee !== 'unassigned' && !assigneeOptions.has(assignee)) {
        people.unshift([assignee, 'No matching assignee']);
    }
    const filteredTasks = tasks
        .map(task => ({ ...task, deadline: getTaskDeadline(task, today) }))
        .filter(task => {
            const assigned = task.assignees ?? [];
            const matchesAssignee = !assignee || (assignee === 'unassigned'
                ? assigned.length === 0
                : assigned.some(person => person.id === assignee));
            const searchableText = [task.title, task.description, ...assigned.map(person => person.name)];
            const matchesStatus = status === 'open' ? task.status !== 'COMPLETED' : !status || task.status === status;
            return matchesStatus
                && (!priority || task.priority === priority)
                && (!deadline || task.deadline.status === deadline)
                && matchesAssignee
                && (!searchTerm || searchableText.some(text => text?.toLowerCase().includes(searchTerm)));
        });

    if (sort === 'deadline') {
        filteredTasks.sort((a, b) => {
            if (!a.deadline.date) return b.deadline.date ? 1 : 0;
            if (!b.deadline.date) return -1;
            return a.deadline.date.localeCompare(b.deadline.date);
        });
    }

    const filters = [
        ['status', 'Status', status, 'All statuses', [['open', 'Open tasks'], ...taskStatuses.map(item => [item.value, item.label])]],
        ['priority', 'Priority', priority, 'All priorities', selectOptions.priority],
        ['deadline', 'Deadline', deadline, 'Any deadline', selectOptions.deadline],
        ['sort', 'Sort by', sort, 'Newest first', selectOptions.sort],
    ];
    if (isAdmin) {
        filters.splice(3, 0, [
            'assignee', 'Assignee', assignee, 'All assignees', [['unassigned', 'Unassigned'], ...people],
        ]);
    }

    return (
        <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-slate-900">Tasks</h2>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1" role="group" aria-label="Task view">
                        <button type="button" onClick={() => setFilter('view', '')} aria-pressed={!isBoard}
                            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium ${!isBoard ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                            <Grid2X2 size={16} aria-hidden="true" /> Cards
                        </button>
                        <button type="button" onClick={() => setFilter('view', 'board')} aria-pressed={isBoard}
                            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium ${isBoard ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                            <Columns3 size={16} aria-hidden="true" /> Board
                        </button>
                    </div>
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setEditorOpen(true)}
                            className="flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                        >
                            <Plus size={17} aria-hidden="true" /> New Task
                        </button>
                    )}
                </div>
            </div>

            <section aria-label="Task filters" className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <label className="block">
                    <span className="mb-1 block text-sm font-medium text-slate-700">Search tasks</span>
                    <span className="relative block">
                        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input type="search" className={`${controlClass} pl-9`} placeholder="Title, description, or assignee"
                            value={query} onChange={event => setFilter('q', event.target.value)} />
                    </span>
                </label>
                <div className={`mt-4 grid grid-cols-2 gap-3 ${isAdmin ? 'lg:grid-cols-5' : 'md:grid-cols-4'}`}>
                    {filters.map(([name, label, value, defaultLabel, options]) => (
                        <Filter key={name} {...{ name, label, value, defaultLabel, options, setFilter }} />
                    ))}
                </div>
                <div className="mt-4 flex min-h-6 items-center justify-between gap-2">
                    <p className="text-sm text-slate-500" role="status">
                        {!loading && !loadFailed && `Showing ${filteredTasks.length} of ${tasks.length} tasks`}
                    </p>
                    {hasFilters && (
                        <button type="button" onClick={() => updateFilters(new URLSearchParams(isBoard ? { view: 'board' } : {}))}
                            className="text-sm font-medium text-brand-700 hover:underline">
                            Reset filters
                        </button>
                    )}
                </div>
            </section>

            {loading ? (
                <p className="py-12 text-center text-slate-500" role="status">Loading tasks…</p>
            ) : loadFailed ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                    <p role="alert" className="text-slate-600">Couldn’t load tasks.</p>
                    <button type="button" onClick={() => fetchTasks()} className="mt-3 font-medium text-brand-700 hover:underline">Try again</button>
                </div>
            ) : isBoard ? (
                <TaskBoard tasks={filteredTasks} taskSearch={taskSearch}
                    onMove={updated => setTasks(current => current.map(task => task.id === updated.id ? updated : task))} />
            ) : filteredTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-white py-12 text-center text-slate-500">
                    {tasks.length === 0 ? 'No tasks assigned yet.' : 'No tasks match your filters.'}
                </p>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                    {filteredTasks.map(task => <TaskCard key={task.id} task={task} taskSearch={taskSearch} />)}
                </div>
            )}

            {editorOpen && (
                <TaskEditor onClose={() => setEditorOpen(false)} onSaved={task => {
                    setTasks(current => [task, ...current]);
                    setEditorOpen(false);
                }} />
            )}
        </div>
    );
}

export default Tasks;
