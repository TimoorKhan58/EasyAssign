import { startTransition, useCallback, useEffect, useOptimistic, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Plus, Search } from 'lucide-react';
import TaskDeadline from '../components/TaskDeadline';
import { getTaskDeadline } from '../utils/taskDeadline';

const controlClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500';

const Tasks = () => {
    const { user } = useAuth();
    const [urlParams, setUrlParams] = useSearchParams();
    const [searchParams, showSearchParams] = useOptimistic(urlParams);
    const query = searchParams.get('q') ?? '';
    const statusFilter = searchParams.get('status') ?? '';
    const priorityFilter = searchParams.get('priority') ?? '';
    const deadlineFilter = searchParams.get('deadline') ?? '';
    const sort = searchParams.get('sort') ?? '';
    const hasFilters = Boolean(query || statusFilter || priorityFilter || deadlineFilter || sort);

    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    // Modal & Form State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [staffList, setStaffList] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState('MEDIUM');
    const [dueDate, setDueDate] = useState('');
    const [selectedAssignees, setSelectedAssignees] = useState([]); // Array of IDs

    const fetchTasks = useCallback(async (signal) => {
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

    const isAdmin = user?.role === 'ADMIN';

    useEffect(() => {
        const controller = new AbortController();
        fetchTasks(controller.signal);
        if (isAdmin) {
            api.get('/users', { signal: controller.signal })
                .then(({ data }) => setStaffList(data))
                .catch(error => {
                    if (!controller.signal.aborted) console.error('Failed to fetch staff', error);
                });
        }
        return () => controller.abort();
    }, [fetchTasks, isAdmin]);

    const updateFilters = (next, replace = false) => {
        startTransition(() => {
            showSearchParams(next);
            setUrlParams(next, { replace });
        });
    };

    const setFilter = (key, value) => {
        // The URL may already have changed while the router renders the previous filters.
        const next = new URLSearchParams(window.location.search);
        if (value) next.set(key, value);
        else next.delete(key);
        updateFilters(next, key === 'q');
    };

    const today = new Date();
    const searchTerm = query.trim().toLowerCase();
    const filteredTasks = tasks
        .map(task => ({ ...task, deadline: getTaskDeadline(task, today) }))
        .filter(task => {
            const matchesStatus = !statusFilter || task.status === statusFilter;
            const matchesPriority = !priorityFilter || task.priority === priorityFilter;
            const matchesDeadline = !deadlineFilter || task.deadline.status === deadlineFilter;
            const searchableText = [task.title, task.description, ...(task.assignees ?? []).map(user => user.name)];
            const matchesSearch = !searchTerm || searchableText.some(text => text?.toLowerCase().includes(searchTerm));
            return matchesStatus && matchesPriority && matchesDeadline && matchesSearch;
        });

    if (sort === 'deadline') {
        filteredTasks.sort((a, b) => {
            if (!a.deadline.date) return b.deadline.date ? 1 : 0;
            if (!b.deadline.date) return -1;
            return a.deadline.date.localeCompare(b.deadline.date);
        });
    }

    const handleCreateTask = async (e) => {
        e.preventDefault();
        try {
            await api.post('/tasks', {
                title,
                description,
                priority,
                dueDate: dueDate ? dueDate : null,
                assigneeIds: selectedAssignees
            });
            setIsModalOpen(false);
            // Reset form
            setTitle('');
            setDescription('');
            setPriority('MEDIUM');
            setDueDate('');
            setSelectedAssignees([]);
            fetchTasks();
        } catch (err) {
            alert('Failed to create task');
            console.error(err);
        }
    };

    const toggleAssignee = (id) => {
        if (selectedAssignees.includes(id)) {
            setSelectedAssignees(selectedAssignees.filter(uid => uid !== id));
        } else {
            setSelectedAssignees([...selectedAssignees, id]);
        }
    };

    return (
        <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-slate-900">Tasks</h2>
                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-white shadow-sm transition hover:bg-brand-700"
                    >
                        <Plus size={18} aria-hidden="true" />
                        New Task
                    </button>
                )}
            </div>

            <section aria-label="Task filters" className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <label className="block">
                    <span className="mb-1 block text-sm font-medium text-slate-700">Search tasks</span>
                    <span className="relative block">
                        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            type="search"
                            className={`${controlClass} pl-9`}
                            placeholder="Title, description, or assignee"
                            value={query}
                            onChange={event => setFilter('q', event.target.value)}
                        />
                    </span>
                </label>
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="min-w-0">
                        <label htmlFor="task-filter-status" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                        <select id="task-filter-status" className={controlClass} value={statusFilter} onChange={event => setFilter('status', event.target.value)}>
                            <option value="">All statuses</option>
                            <option value="PENDING">Pending</option>
                            <option value="IN_PROGRESS">In progress</option>
                            <option value="COMPLETED">Completed</option>
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="task-filter-priority" className="mb-1 block text-sm font-medium text-slate-700">Priority</label>
                        <select id="task-filter-priority" className={controlClass} value={priorityFilter} onChange={event => setFilter('priority', event.target.value)}>
                            <option value="">All priorities</option>
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="task-filter-deadline" className="mb-1 block text-sm font-medium text-slate-700">Deadline</label>
                        <select id="task-filter-deadline" className={controlClass} value={deadlineFilter} onChange={event => setFilter('deadline', event.target.value)}>
                            <option value="">Any deadline</option>
                            <option value="overdue">Overdue</option>
                            <option value="today">Due today</option>
                            <option value="upcoming">Next 7 days</option>
                            <option value="none">No due date</option>
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="task-filter-sort" className="mb-1 block text-sm font-medium text-slate-700">Sort by</label>
                        <select id="task-filter-sort" className={controlClass} value={sort} onChange={event => setFilter('sort', event.target.value)}>
                            <option value="">Newest first</option>
                            <option value="deadline">Earliest due date</option>
                        </select>
                    </div>
                </div>
                <div className="mt-4 flex min-h-6 items-center justify-between gap-2">
                    <p className="text-sm text-slate-500" role="status">
                        {!loading && !loadFailed && `Showing ${filteredTasks.length} of ${tasks.length} tasks`}
                    </p>
                    {hasFilters && (
                        <button type="button" onClick={() => updateFilters(new URLSearchParams())} className="text-sm font-medium text-brand-700 hover:underline">
                            Reset filters
                        </button>
                    )}
                </div>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {loading ? (
                    <div className="col-span-full text-center text-slate-500 py-12">Loading tasks...</div>
                ) : loadFailed ? (
                    <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center">
                        <p role="alert" className="text-slate-600">Couldn’t load tasks.</p>
                        <button type="button" onClick={() => fetchTasks()} className="mt-3 font-medium text-brand-700 hover:underline">
                            Try again
                        </button>
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <div className="col-span-full text-center text-slate-500 py-12 bg-white rounded-xl border border-slate-200 border-dashed">
                        {tasks.length === 0 ? 'No tasks assigned yet.' : 'No tasks match your filters.'}
                    </div>
                ) : (
                    filteredTasks.map(task => (
                        <Link
                            key={task.id}
                            to={`/tasks/${task.id}`}
                            state={{ taskSearch: searchParams.toString() }}
                            className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full 
                   ${task.priority === 'HIGH' ? 'bg-red-100 text-red-700' :
                                        task.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                                    {task.priority}
                                </span>
                                <span className="text-xs text-slate-400">{new Date(task.createdAt).toLocaleDateString()}</span>
                            </div>

                            <h3 className="mb-2 break-words text-lg font-semibold text-slate-800">{task.title}</h3>
                            <p className="mb-4 line-clamp-3 flex-1 break-words text-sm text-slate-500">{task.description}</p>
                            <div className="mb-4"><TaskDeadline deadline={task.deadline} /></div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-auto">
                                <div className="flex -space-x-2">
                                    {task.assignees?.map(u => (
                                        <div key={u.id} className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-xs font-bold text-slate-600" title={u.name}>
                                            {u.name[0]}
                                        </div>
                                    ))}
                                </div>
                                <span className={`text-xs font-bold px-2 py-1 rounded 
                   ${task.status === 'COMPLETED' ? 'text-green-600 bg-green-50' :
                                        task.status === 'IN_PROGRESS' ? 'text-blue-600 bg-blue-50' : 'text-slate-500 bg-slate-100'}`}>
                                    {task.status.replace('_', ' ')}
                                </span>
                            </div>
                        </Link>
                    ))
                )}
            </div>

            {/* Create Task Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                            <h3 className="text-lg font-bold text-slate-800">Create New Task</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                &times;
                            </button>
                        </div>
                        <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                            <div>
                                <label htmlFor="new-task-title" className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                                <input
                                    id="new-task-title"
                                    type="text"
                                    required
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="new-task-description" className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                                <textarea
                                    id="new-task-description"
                                    required
                                    rows={3}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="new-task-priority" className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                                    <select
                                        id="new-task-priority"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                                        value={priority}
                                        onChange={e => setPriority(e.target.value)}
                                    >
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">High</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="new-task-due-date" className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                                    <input
                                        id="new-task-due-date"
                                        type="date"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                                        value={dueDate}
                                        onChange={e => setDueDate(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Assign To</label>
                                <div className="border border-slate-200 rounded-lg p-3 max-h-40 overflow-y-auto space-y-2">
                                    {staffList.length === 0 ? (
                                        <p className="text-xs text-slate-400">No staff available</p>
                                    ) : (
                                        staffList.map(staff => (
                                            <label key={staff.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedAssignees.includes(staff.id)}
                                                    onChange={() => toggleAssignee(staff.id)}
                                                    className="rounded text-brand-600 focus:ring-brand-500"
                                                />
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-slate-800">{staff.name}</p>
                                                    <p className="text-xs text-slate-400">{staff.email}</p>
                                                </div>
                                            </label>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700">Create Task</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tasks;
