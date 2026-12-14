import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle, Clock, Columns3 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/auth';
import TaskDeadline from '../components/TaskDeadline';
import TeamWorkload from '../components/TeamWorkload';
import { getTaskDeadline } from '../utils/taskDeadline';
import { getTaskStatusLabel } from '../utils/taskStatus';

const cardClass = 'flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm xl:p-6';

function StatCard({ label, value, icon, color, to }) {
    const Icon = icon;
    const content = (
        <>
            <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
            </div>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${color}`}>
                <Icon size={20} className="text-white" aria-hidden="true" />
            </div>
        </>
    );

    if (to) {
        return (
            <Link to={to} className={`${cardClass} transition hover:border-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500`}>
                {content}
                <ArrowRight size={16} className="hidden shrink-0 text-slate-500 sm:block" aria-hidden="true" />
            </Link>
        );
    }
    return <div className={cardClass}>{content}</div>;
}

const Dashboard = () => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        api.get('/tasks', { signal: controller.signal })
            .then(({ data }) => setTasks(data))
            .catch(() => {
                if (!controller.signal.aborted) setLoadFailed(true);
            });
        return () => controller.abort();
    }, []);

    const today = new Date();
    const tasksWithDeadlines = (tasks ?? []).map(task => ({ ...task, deadline: getTaskDeadline(task, today) }));
    const completed = tasksWithDeadlines.filter(task => task.status === 'COMPLETED').length;
    const overdue = tasksWithDeadlines.filter(task => task.deadline.status === 'overdue').length;
    const recentTasks = tasksWithDeadlines.slice(0, 5);
    const showWorkload = user?.role === 'ADMIN' && tasks !== null;

    return (
        <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
                <Link to="/tasks?view=board" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-brand-700 shadow-sm hover:border-brand-300">
                    <Columns3 size={16} aria-hidden="true" /> Open task board
                </Link>
            </div>

            <div className="mb-8 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-6">
                <StatCard label="Total tasks" value={tasks ? tasks.length : '—'} icon={CheckCircle} color="bg-blue-600" />
                <StatCard label="Open" value={tasks ? tasks.length - completed : '—'} icon={Clock} color="bg-amber-600" />
                <StatCard label="Completed" value={tasks ? completed : '—'} icon={CheckCircle} color="bg-green-600" />
                <StatCard label="Overdue" value={tasks ? overdue : '—'} icon={AlertTriangle} color="bg-red-600" to="/tasks?deadline=overdue" />
            </div>

            <div className={`grid items-start gap-5 ${showWorkload ? 'xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}`}>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                        <h3 className="font-semibold text-slate-800">Recent Tasks</h3>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {loadFailed ? (
                            <p role="alert" className="p-6 text-center text-slate-600">Couldn’t load recent tasks.</p>
                        ) : !tasks ? (
                            <p role="status" className="p-6 text-center text-slate-600">Loading tasks…</p>
                        ) : recentTasks.length === 0 ? (
                            <p className="p-6 text-center text-slate-600">No tasks found</p>
                        ) : (
                            recentTasks.map(task => (
                                <Link
                                    key={task.id}
                                    to={`/tasks/${task.id}`}
                                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 transition hover:bg-slate-50 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:px-6"
                                >
                                    <div className="min-w-0">
                                        <p className="break-words font-medium text-slate-800">{task.title}</p>
                                        <p className="text-sm text-slate-500">{getTaskStatusLabel(task.status)} • {task.priority}</p>
                                    </div>
                                    <TaskDeadline deadline={task.deadline} />
                                </Link>
                            ))
                        )}
                    </div>
                </div>
                {showWorkload && <TeamWorkload tasks={tasksWithDeadlines} />}
            </div>
        </div>
    );
};

export default Dashboard;
