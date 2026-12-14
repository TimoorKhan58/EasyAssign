import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, CheckSquare, LogOut, Briefcase } from 'lucide-react';
import clsx from 'clsx';

const AppLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'STAFF'] },
        { to: '/tasks', label: 'Tasks', icon: CheckSquare, roles: ['ADMIN', 'STAFF'] },
        { to: '/staff', label: 'Staff', icon: Users, roles: ['ADMIN'] },
    ];

    return (
        <div className="flex min-h-dvh flex-col bg-slate-100 md:h-dvh md:flex-row md:overflow-hidden">
            {/* Sidebar */}
            <aside className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-white md:w-56 md:shrink-0 md:flex-col md:items-stretch md:border-b-0 md:border-r xl:w-64">
                <div className="flex items-center gap-2 p-4 md:gap-3 md:p-6">
                    <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold">
                        <Briefcase size={20} />
                    </div>
                    <h1 className="text-xl font-bold text-slate-800">EasyAssign</h1>
                </div>

                <nav className="order-last flex w-full flex-wrap gap-1 px-4 pb-3 md:order-none md:flex-1 md:flex-col md:flex-nowrap md:py-4" aria-label="Main navigation">
                    {navItems.map((item) => (
                        item.roles.includes(user?.role) && (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={({ isActive }) =>
                                    clsx(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                                        isActive
                                            ? "bg-brand-50 text-brand-700"
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                    )
                                }
                            >
                                <item.icon size={18} />
                                {item.label}
                            </NavLink>
                        )
                    ))}
                </nav>

                <div className="p-3 md:border-t md:border-slate-100 md:p-4">
                    <div className="mb-4 hidden items-center gap-3 px-2 md:flex">
                        <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                            {user?.name?.[0] || 'U'}
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
                            <p className="text-xs text-slate-500 truncate">{user?.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="min-w-0 flex-1 md:overflow-auto">
                <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default AppLayout;
