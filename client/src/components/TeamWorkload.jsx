import { Link } from 'react-router-dom';

export default function TeamWorkload({ tasks }) {
    const byAssignee = new Map();
    for (const task of tasks) {
        if (task.status === 'COMPLETED') continue;
        const people = task.assignees?.length ? task.assignees : [{ id: 'unassigned', name: 'Unassigned' }];
        for (const person of people) {
            const current = byAssignee.get(person.id) ?? { ...person, open: 0, overdue: 0 };
            current.open += 1;
            if (task.deadline.status === 'overdue') current.overdue += 1;
            byAssignee.set(person.id, current);
        }
    }
    const rows = [...byAssignee.values()].sort((a, b) => b.overdue - a.overdue || b.open - a.open || a.name.localeCompare(b.name));

    return (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-labelledby="team-workload">
            <h3 id="team-workload" className="border-b border-slate-100 px-4 py-4 font-semibold text-slate-800 sm:px-6">Team workload</h3>
            {rows.length ? (
                <div className="max-h-80 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
                            <tr>
                                <th scope="col" className="px-4 py-2.5 font-semibold sm:pl-6">Assignee</th>
                                <th scope="col" className="px-2 py-2.5 text-right font-semibold">Open</th>
                                <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-semibold sm:pr-6">Overdue</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.map(person => (
                                <tr key={person.id}>
                                    <th scope="row" className="break-words px-4 py-3 font-medium sm:pl-6">
                                        <Link
                                            to={`/tasks?${new URLSearchParams({ view: 'board', status: 'open', assignee: person.id })}`}
                                            className="text-brand-700 hover:underline"
                                        >
                                            {person.name}
                                        </Link>
                                    </th>
                                    <td className="px-2 py-3 text-right tabular-nums text-slate-700">{person.open}</td>
                                    <td className={`py-3 pl-2 pr-4 text-right tabular-nums sm:pr-6 ${person.overdue ? 'font-semibold text-rose-700' : 'text-slate-500'}`}>
                                        {person.overdue}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="p-5 text-sm text-slate-600">No open tasks.</p>
            )}
        </section>
    );
}
