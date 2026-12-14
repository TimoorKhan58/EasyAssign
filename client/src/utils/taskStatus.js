export const taskStatuses = [
    { value: 'PENDING', label: 'Pending', badge: 'bg-slate-100 text-slate-700', dot: 'bg-slate-500' },
    { value: 'IN_PROGRESS', label: 'In progress', badge: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
    { value: 'COMPLETED', label: 'Completed', badge: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-600' },
];

export function getTaskStatus(value) {
    return taskStatuses.find(status => status.value === value);
}

export function getTaskStatusLabel(value) {
    return getTaskStatus(value)?.label ?? value;
}
