import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Pencil, Send } from 'lucide-react';
import { useAuth } from '../context/auth';
import api from '../services/api';
import TaskDeadline from '../components/TaskDeadline';
import TaskEditor from '../components/TaskEditor';
import { getTaskDeadline } from '../utils/taskDeadline';
import { getTaskStatusLabel, taskStatuses } from '../utils/taskStatus';

const panelClass = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6';

function TaskDetail({ id }) {
    const { user } = useAuth();
    const { state } = useLocation();
    const taskListUrl = state?.taskSearch ? `/tasks?${state.taskSearch}` : '/tasks';
    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [attempt, setAttempt] = useState(0);
    const [loadError, setLoadError] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [statusSaving, setStatusSaving] = useState(false);
    const [statusError, setStatusError] = useState('');
    const [comment, setComment] = useState('');
    const [commentError, setCommentError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        api.get(`/tasks/${id}`, { signal: controller.signal })
            .then(({ data }) => setTask(data))
            .catch(error => {
                if (controller.signal.aborted) return;
                setLoadError(error.response?.status === 404 ? 'notFound' : 'failed');
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [id, attempt]);

    function retry() {
        setLoadError('');
        setLoading(true);
        setAttempt(previous => previous + 1);
    }

    async function updateStatus(status) {
        if (status === task.status || statusSaving) return;
        setStatusSaving(true);
        setStatusError('');
        try {
            const { data } = await api.put(`/tasks/${id}`, { status });
            setTask(previous => ({ ...previous, ...data }));
        } catch (error) {
            setStatusError(error.response?.data?.message || 'Could not update the status. Try again.');
        } finally {
            setStatusSaving(false);
        }
    }

    async function addComment(event) {
        event.preventDefault();
        if (!comment.trim() || submitting) return;
        setSubmitting(true);
        setCommentError('');
        try {
            const { data } = await api.post(`/tasks/${id}/comments`, { content: comment.trim() });
            setTask(previous => ({ ...previous, comments: [...previous.comments, data] }));
            setComment('');
        } catch (error) {
            setCommentError(error.response?.data?.message || 'Could not post the comment. Try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="mx-auto max-w-5xl">
            <Link to={taskListUrl} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900">
                <ArrowLeft size={18} aria-hidden="true" /> Back to Tasks
            </Link>
            {loading ? (
                <p className={panelClass} role="status">Loading task…</p>
            ) : loadError || !task ? (
                <div className={panelClass} role="alert">
                    <p>{loadError === 'notFound' ? 'This task is unavailable.' : 'Couldn’t load this task.'}</p>
                    {loadError === 'failed' && (
                        <button type="button" onClick={retry} className="mt-3 text-sm font-medium text-brand-700 hover:underline">Try again</button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
                    <section className={`${panelClass} lg:col-span-2`} aria-labelledby="task-title">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-slate-500">Created {new Date(task.createdAt).toLocaleDateString()}</p>
                            {user?.role === 'ADMIN' && (
                                <button type="button" disabled={statusSaving} onClick={() => setEditorOpen(true)}
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                                    <Pencil size={15} aria-hidden="true" /> Edit task
                                </button>
                            )}
                        </div>
                        <h1 id="task-title" className="mb-3 break-words text-3xl font-bold text-slate-900">{task.title}</h1>
                        <p className="whitespace-pre-wrap break-words text-slate-600">{task.description}</p>
                        <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-3">
                            <div className="min-w-0">
                                <dt className="mb-2 text-sm font-semibold text-slate-900">Assignees</dt>
                                <dd className="text-sm text-slate-600">
                                    {task.assignees?.length ? task.assignees.map(person => person.name).join(', ') : 'Unassigned'}
                                </dd>
                            </div>
                            <div>
                                <dt className="mb-2 text-sm font-semibold text-slate-900">Due date</dt>
                                <dd><TaskDeadline deadline={getTaskDeadline(task)} /></dd>
                            </div>
                            <div>
                                <dt className="mb-2 text-sm font-semibold text-slate-900">Priority</dt>
                                <dd className="text-sm capitalize text-slate-600">{task.priority.toLowerCase()}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className={panelClass} aria-labelledby="task-status">
                        <h2 id="task-status" className="mb-3 text-sm font-semibold text-slate-900">Status</h2>
                        <div className="space-y-2">
                            {!taskStatuses.some(status => status.value === task.status) && (
                                <p className="text-sm text-slate-600">Current status: {getTaskStatusLabel(task.status)}</p>
                            )}
                            {taskStatuses.map(({ value, label }) => (
                                <button key={value} type="button" aria-pressed={task.status === value}
                                    disabled={statusSaving} onClick={() => updateStatus(value)}
                                    className={`flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-sm font-medium transition disabled:opacity-60 ${task.status === value
                                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                                    {label}
                                    {task.status === value && <CheckCircle size={16} aria-hidden="true" />}
                                </button>
                            ))}
                        </div>
                        {statusError && <p role="alert" className="mt-3 text-sm text-rose-700">{statusError}</p>}
                    </section>

                    <section className={`${panelClass} lg:col-span-2`} aria-labelledby="task-comments">
                        <h2 id="task-comments" className="mb-5 text-lg font-semibold text-slate-900">
                            Comments <span className="ml-1 text-sm font-normal text-slate-500">({task.comments.length})</span>
                        </h2>
                        {task.comments.length ? (
                            <ul className="mb-5 space-y-4">
                                {task.comments.map(comment => (
                                    <li key={comment.id} className="rounded-xl bg-slate-50 p-4">
                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-sm font-semibold text-slate-900">{comment.user?.name || 'Staff member'}</span>
                                            <span className="text-xs text-slate-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                        </div>
                                        <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{comment.content}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mb-5 text-sm text-slate-500">No comments yet.</p>
                        )}
                        <form onSubmit={addComment} className="flex gap-2">
                            <input
                                aria-label="Comment"
                                type="text"
                                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
                                placeholder="Write a comment..."
                                value={comment}
                                onChange={event => setComment(event.target.value)}
                            />
                            <button type="submit" aria-label="Post comment" disabled={submitting || !comment.trim()}
                                className="rounded-lg bg-brand-600 p-2.5 text-white hover:bg-brand-700 disabled:opacity-50">
                                <Send size={18} aria-hidden="true" />
                            </button>
                        </form>
                        {commentError && <p role="alert" className="mt-3 text-sm text-rose-700">{commentError}</p>}
                    </section>
                </div>
            )}

            {editorOpen && (
                <TaskEditor task={task} onClose={() => setEditorOpen(false)} onSaved={updated => {
                    setTask(previous => ({ ...previous, ...updated }));
                    setEditorOpen(false);
                }} />
            )}
        </div>
    );
}

export default function TaskDetails() {
    const { id } = useParams();
    return <TaskDetail key={id} id={id} />;
}
