import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { User } from '../../contexts/LearnerContext';
import BackButton from '../common/BackButton';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  user?: User | null;
}

const AppShell: React.FC<AppShellProps> = ({
  children,
  title,
  user,
}) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const renderSidebarItem = (path: string, label: string, icon: React.ReactNode) => (
    <Link
      to={path}
      className={`flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors mb-1 ${isActive(path)
        ? 'bg-primary/10 text-primary'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
        }`}
    >
      <span className={`mr-3 ${isActive(path) ? 'text-primary' : 'text-gray-400'}`}>
        {icon}
      </span>
      {label}
    </Link>
  );

  const getSidebarItems = () => {
    if (!user) return null;

    const commonItems = (
      <>
        <div className="my-4 border-t border-gray-100 mx-4"></div>
        {renderSidebarItem('/profile', 'My Profile', (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
        ))}
      </>
    );

    return (
      <>
        {renderSidebarItem('/employee/dashboard', 'Dashboard', <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>)}
        {renderSidebarItem('/employee/my-trainings', 'My Trainings', <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>)}
        {commonItems}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-surface shadow-xl transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-20 border-b border-gray-100">
            <div className="flex items-center gap-3 text-primary-dark">
              <img src="/training.svg" alt="" className="h-10 w-10" />
              <span className="text-base font-bold leading-tight">Security Awareness<br />Training</span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
            {getSidebarItems()}
          </nav>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:ml-64 transition-all duration-300">
        {/* Top Bar for Mobile Toggle & User Info */}
        <header className="bg-surface shadow-sm sticky top-0 z-30 px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <button
              className="md:hidden text-gray-500 focus:outline-none"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div className="hidden md:block">
              <BackButton />
            </div>

            <h1 className="text-xl font-bold text-gray-900 md:hidden">{title}</h1>
            <h1 className="text-2xl font-bold text-gray-900 hidden md:block">{title}</h1>
          </div>

          <div className="flex items-center space-x-4">
            {user && (
              <Link to="/profile" className="flex items-center hover:opacity-80 transition-opacity cursor-pointer">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold mr-2">
                  {user.full_name?.charAt(0) || 'U'}
                </div>
                <span className="text-sm font-medium text-gray-700 hidden sm:block">{user.full_name}</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
