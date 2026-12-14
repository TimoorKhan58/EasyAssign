import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import api from '../services/api';
import { getTaskDeadline } from '../utils/taskDeadline';

const fieldClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500';

export default function TaskEditor({ task, onSaved, onClose }) {
    const dialog = useRef(null);
    const headingId = useId();
    const [title, setTitle] = useState(task?.title ?? '');
    const [description, setDescription] = useState(task?.description ?? '');
    const [priority, setPriority] = useState(task?.priority ?? 'MEDIUM');
    const [dueDate, setDueDate] = useState(task ? getTaskDeadline(task).date ?? '' : '');
    const [selected, setSelected] = useState(() => new Set(task?.assignees?.map(person => person.id)));
    const [staff, setStaff] = useState(null);
    const [staffError, setStaffError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [saveError, setSaveError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const element = dialog.current;
        element.showModal();
        return () => element.close();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        api.get('/users', { signal: controller.signal })
            .then(({ data }) => setStaff(data))
            .catch(() => {
                if (!controller.signal.aborted) setStaffError(true);
            });
        return () => controller.abort();
    }, [attempt]);

    const people = new Map((task?.assignees ?? []).map(person => [person.id, person]));
    staff?.forEach(person => people.set(person.id, person));

    function toggleAssignee(id) {
        setSelected(previous => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    async function save(event) {
        event.preventDefault();
        if (saving || !staff) return;
        setSaving(true);
        setSaveError('');

        const data = {
            title: title.trim(),
            description: description.trim(),
            priority,
            dueDate: dueDate || null,
            assigneeIds: [...selected],
        };

        if (task) {
            if (data.title === task.title) delete data.title;
            if (data.description === task.description) delete data.description;
            if (data.priority === task.priority) delete data.priority;
            if (data.dueDate === getTaskDeadline(task).date) delete data.dueDate;
            const assigned = task.assignees ?? [];
            if (assigned.length === selected.size && assigned.every(person => selected.has(person.id))) delete data.assigneeIds;
            if (Object.keys(data).length === 0) {
                onClose();
                return;
            }
        }

        try {
            const response = task
                ? await api.put(`/tasks/${task.id}`, data)
                : await api.post('/tasks', data);
            onSaved(response.data);
        } catch (error) {
            setSaveError(error.response?.data?.message || 'Could not save the task. Try again.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby={headingId}
            onCancel={event => {
                event.preventDefault();
                if (!saving) onClose();
            }}
            className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50"
        >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
                <h2 id={headingId} className="text-lg font-semibold">{task ? 'Edit task' : 'Create new task'}</h2>
                <button type="button" aria-label="Close" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                    <X size={18} aria-hidden="true" />
                </button>
            </header>
            <form onSubmit={save} className="space-y-4 p-5 sm:p-6">
                <div>
                    <label htmlFor={`${headingId}-title`} className="text-sm font-medium">Title</label>
                    <input id={`${headingId}-title`} required className={fieldClass} value={title} onChange={event => setTitle(event.target.value)} />
                </div>
                <div>
                    <label htmlFor={`${headingId}-description`} className="text-sm font-medium">Description</label>
                    <textarea id={`${headingId}-description`} required rows={4} className={fieldClass} value={description} onChange={event => setDescription(event.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="min-w-0">
                        <label htmlFor={`${headingId}-priority`} className="text-sm font-medium">Priority</label>
                        <select id={`${headingId}-priority`} className={fieldClass} value={priority} onChange={event => setPriority(event.target.value)}>
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor={`${headingId}-due-date`} className="text-sm font-medium">Due date</label>
                        <input id={`${headingId}-due-date`} type="date" className={fieldClass} value={dueDate} onChange={event => setDueDate(event.target.value)} />
                    </div>
                </div>
                <fieldset>
                    <legend className="text-sm font-medium">Assignees</legend>
                    <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                        {staffError ? (
                            <div className="p-2 text-sm" role="alert">
                                <p>Couldn’t load staff.</p>
                                <button type="button" className="mt-1 font-medium text-brand-700 hover:underline" onClick={() => {
                                    setStaffError(false);
                                    setAttempt(previous => previous + 1);
                                }}>Try again</button>
                            </div>
                        ) : !staff ? (
                            <p className="p-2 text-sm text-slate-500" role="status">Loading staff…</p>
                        ) : people.size === 0 ? (
                            <p className="p-2 text-sm text-slate-500">No staff available.</p>
                        ) : [...people.values()].map(person => (
                            <label key={person.id} className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-slate-50">
                                <input type="checkbox" checked={selected.has(person.id)} onChange={() => toggleAssignee(person.id)} />
                                <span className="min-w-0 break-words text-sm">{person.name}</span>
                                {person.status === 'INACTIVE' && <span className="ml-auto text-xs text-slate-500">Inactive</span>}
                            </label>
                        ))}
                    </div>
                </fieldset>
                {saveError && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{saveError}</p>}
                <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button type="button" disabled={saving} onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50">Cancel</button>
                    <button type="submit" disabled={saving || !staff} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                        {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
