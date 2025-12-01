import React, { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Calendar, List, Plus, MessageCircle, Settings, LogOut, User, Moon, Sun, Users, CalendarClock, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../utils/translations';
import { isToday, isTomorrow } from 'date-fns';
import { Logo } from './Logo';

interface LayoutProps {
  children: React.ReactNode;
}

function AppointmentBanner() {
  const { state } = useApp();
  const navigate = useNavigate();

  const upcomingAppointments = useMemo(() => {
    if (state.user?.userType !== 'patient') return [];
    return state.appointments
      .filter(appt => appt.patientId === state.user?.id && !(appt as { isInitial?: boolean }).isInitial && (isToday(appt.date) || isTomorrow(appt.date)))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [state.appointments, state.user]);

  if (upcomingAppointments.length === 0) return null;

  const handleBannerClick = () => {
    navigate('/calendar');
  };



  return (
    <div
      onClick={handleBannerClick}
      className="bg-brand-light/50 border-b border-brand-light text-brand-dark py-1.5 sm:py-2 px-2 sm:px-4 text-center text-xs sm:text-sm cursor-pointer hover:bg-brand-light/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center space-x-1 sm:space-x-2">
        <Bell className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
        <span className="truncate">
          {isToday(upcomingAppointments[0].date)
            ? `${t('apptReminderToday', state.language)} ${new Date(upcomingAppointments[0].date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
            : `${t('apptReminderTomorrow', state.language)} ${new Date(upcomingAppointments[0].date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`}
        </span>
      </div>
    </div>
  );
}

export function Layout({ children }: LayoutProps) {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const uiLanguage = state.user?.language || state.language;

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  const toggleTheme = () => {
    dispatch({ type: 'TOGGLE_THEME' });
  };

  const canGoBack = ['/dashboard', '/calendar', '/chat', '/settings'].includes(location.pathname);

  const patientNavItems = [
    { path: '/dashboard', icon: Home, label: t('home', state.language) },
    { path: '/calendar', icon: Calendar, label: t('calendar', state.language) },
    { path: '/chat', icon: MessageCircle, label: t('chat', state.language) },
  ];

  const doctorNavItems = [
    { path: '/doctor/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/calendar', icon: Calendar, label: 'Calendar' },
    { path: '/doctor/patients', icon: Users, label: 'Patients' },
    { path: '/tracks', icon: List, label: 'Tracks' },
    { path: '/add-track', icon: Plus, label: t('addTrack', state.language) },
    { path: '/doctor/add-appointment', icon: CalendarClock, label: 'Appointments' },
  ];

  const carePartnerNavItems = [
    { path: '/care-partner/dashboard', icon: Home, label: 'Dashboard' },
  ];

  const navItems = state.user?.userType === 'doctor'
    ? doctorNavItems
    : state.user?.userType === 'carePartner'
      ? carePartnerNavItems
      : patientNavItems;

  return (
    <div className="min-h-screen bg-brand-background dark:bg-gray-900 transition-colors">
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-4">
              {canGoBack && (
                <button onClick={() => navigate(-1)} className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors">
                  ←
                </button>
              )}
              <Logo />
            </div>

            <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-4">
              <button onClick={toggleTheme} className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors">
                {state.theme === 'light' ? <Moon className="w-4 h-4 sm:w-5 sm:h-5" /> : <Sun className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>

              <div className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[80px] md:max-w-none truncate">{state.user?.localizedNames?.[state.language] || state.user?.name}</span>
                <span className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-white rounded text-[10px] sm:text-xs ${state.user?.userType === 'doctor' ? 'bg-brand-dark' : 'bg-brand-medium'}`}>
                  <span className="hidden sm:inline">{state.user?.userType === 'doctor' ? 'Doctor' : state.user?.userType === 'patient' ? 'Patient' : state.user?.userType === 'carePartner' ? 'Care Partner' : ''}</span>
                  <span className="sm:hidden">{state.user?.userType === 'doctor' ? 'Dr' : state.user?.userType === 'patient' ? 'P' : state.user?.userType === 'carePartner' ? 'CP' : ''}</span>
                </span>
              </div>


              <Link
                to={
                  state.user?.userType === 'doctor'
                    ? '/doctor/settings'
                    : state.user?.userType === 'carePartner'
                      ? '/care-partner/settings'
                      : '/settings'
                }
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>


              <button onClick={handleLogout} className="flex items-center space-x-1 text-xs sm:text-sm text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors p-2">
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">{t('logout', uiLanguage)}</span>
              </button>
            </div>
          </div>
        </div>
        <AppointmentBanner />
      </header>

      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
          <div className="flex space-x-2 sm:space-x-4 md:space-x-8 overflow-x-auto py-2 sm:py-0 scrollbar-hide">
            {navItems.map(({ path, icon: Icon, label }) => (
              <Link
                key={path}
                to={path}
                className={`flex flex-col sm:flex-row items-center justify-center sm:space-x-2 py-2 sm:py-4 px-2 sm:px-3 border-b-2 sm:border-b-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-w-[60px] sm:min-w-0 ${location.pathname === path
                  ? 'border-brand-dark text-brand-dark dark:border-brand-light dark:text-brand-light'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
              >
                <Icon className="w-5 h-5 sm:w-4 sm:h-4" />
                <span className="mt-1 sm:mt-0 text-[10px] sm:text-sm">{label}</span>
              </Link>
            ))}
          </div>
        </div>
        <style>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
      </nav>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {children}
      </main>
    </div>
  );
}
