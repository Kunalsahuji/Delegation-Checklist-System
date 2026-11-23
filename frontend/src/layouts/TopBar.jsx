import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  ArrowRight,
  Layers,
  Building2,
  HardHat,
  CheckSquare,
  ListTodo,
  FolderGit2,
  Users2,
  Check,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const SEARCHABLE_NAV = [
  // Dashboard
  { title: 'Unified Dashboard', category: 'Overview', path: '/', icon: Layers, keywords: 'home unified dashboard kpis statistics executive operations command' },
  // Checklist
  { title: 'Checklists SOP Setup', category: 'Checklist', path: '/checklist/list', icon: CheckSquare, keywords: 'checklist sop recurring operational tasks setup master' },
  { title: 'Checklist Occurrences', category: 'Checklist', path: '/checklist/occurrences', icon: CheckSquare, keywords: 'tick occurrences daily pending due today compliance' },
  { title: 'Checklist Weekly Report', category: 'Checklist', path: '/checklist/report', icon: CheckSquare, keywords: 'checklist weekly report compliance summary performance' },
  // Delegation
  { title: 'Delegation Task List', category: 'Delegation', path: '/delegation/list', icon: ListTodo, keywords: 'delegation assigned one-off tasks overdue followups shifted' },
  { title: 'Delegation Weekly Report', category: 'Delegation', path: '/delegation/report', icon: ListTodo, keywords: 'delegation weekly report score accountability audit' },
  // CRM
  { title: 'CRM Leads & Pipeline', category: 'CRM', path: '/crm/leads', icon: Building2, keywords: 'crm leads sales pipeline stages conversion customers' },
  { title: 'CRM Enquiries', category: 'CRM', path: '/crm/enquiries', icon: Building2, keywords: 'enquiries fresh inbound calls contact details' },
  { title: 'CRM Lead Assignments', category: 'CRM', path: '/crm/lead-assignments', icon: Building2, keywords: 'lead assignment rules sales executive distribution routing' },
  { title: 'CRM Site Visits', category: 'CRM', path: '/crm/visits', icon: Building2, keywords: 'site visits tours field verified gps locations' },
  { title: 'CRM Follow-ups', category: 'CRM', path: '/crm/followups', icon: Building2, keywords: 'followups calls reminders upcoming client interaction' },
  { title: 'CRM Special Follow-Ups', category: 'CRM', path: '/crm/special-followups', icon: Building2, keywords: 'special followups escalation high priority leads' },
  { title: 'CRM Calendar', category: 'CRM', path: '/crm/calendar', icon: Building2, keywords: 'calendar schedule meetings visits followups' },
  { title: 'CRM Channel Brokers', category: 'CRM', path: '/crm/brokers', icon: Building2, keywords: 'brokers channel partners real estate agents network yards' },
  { title: 'CRM Broker Network', category: 'CRM', path: '/crm/network', icon: Building2, keywords: 'network channel partner hierarchy tiers' },
  { title: 'CRM Meta Leads', category: 'CRM', path: '/crm/meta-leads', icon: Building2, keywords: 'meta leads facebook ads instagram ad campaigns webhook' },
  { title: 'CRM Bulk WhatsApp & SMS', category: 'CRM', path: '/crm/bulk-message', icon: Building2, keywords: 'bulk message campaigns broadcasts whatsapp notifications' },
  // PMS
  { title: 'PMS Projects Catalog', category: 'PMS', path: '/pms/projects', icon: HardHat, keywords: 'pms projects developments catalog master 13 stages' },
  { title: 'PMS Land Acquisition & Feasibility', category: 'PMS', path: '/pms/plots', icon: HardHat, keywords: 'land acquisition plots khasra survey financial feasibility irr' },
  { title: 'PMS Legal Due Diligence', category: 'PMS', path: '/pms/legal-cases', icon: HardHat, keywords: 'legal cases due diligence title search advocates courts' },
  { title: 'PMS Land Purchase & Registry', category: 'PMS', path: '/pms/land-purchases', icon: HardHat, keywords: 'land purchase registry deed stamps sub-registrar mutation' },
  { title: 'PMS Project Planning & Sanctions', category: 'PMS', path: '/pms/planning', icon: HardHat, keywords: 'planning sanctions noc layout drawings rera sanction master plan' },
  { title: 'PMS Pre-Site Mobilization', category: 'PMS', path: '/pms/pre-site-start', icon: HardHat, keywords: 'pre-site mobilization boundary wall site office batching plant electricity' },
  { title: 'PMS Baseline Planning & Budget Locks', category: 'PMS', path: '/pms/baseline', icon: HardHat, keywords: 'baseline lock budget bom labour gangs milestone lock' },
  { title: 'PMS Procurement & Stock', category: 'PMS', path: '/pms/procurement', icon: HardHat, keywords: 'procurement purchase orders steel cement sand inventory materials' },
  { title: 'PMS Construction Execution (DPR)', category: 'PMS', path: '/pms/construction', icon: HardHat, keywords: 'construction execution dpr daily progress civil structural site log' },
  { title: 'PMS Quality Control & Snags', category: 'PMS', path: '/pms/quality', icon: HardHat, keywords: 'quality control snags defects punch list cube test inspection' },
  { title: 'PMS Project Control & Variance', category: 'PMS', path: '/pms/project-control', icon: HardHat, keywords: 'project control variance delays cpi spi cost schedule overruns' },
  { title: 'PMS Finance & Contractor RA Bills', category: 'PMS', path: '/pms/finance', icon: HardHat, keywords: 'finance contractor ra bills payments retention tds work order' },
  { title: 'PMS Handover & Possession', category: 'PMS', path: '/pms/handover', icon: HardHat, keywords: 'handover possession customer keys fit-out occupation certificate' },
  { title: 'PMS After-Sales & Warranty (DLP)', category: 'PMS', path: '/pms/after-sales', icon: HardHat, keywords: 'after-sales warranty dlp defect liability maintenance customer support' },
  // Administration
  { title: 'Master Departments', category: 'Admin', path: '/master/departments', icon: FolderGit2, keywords: 'departments master organizational units hierarchy' },
  { title: 'Employees & Roles RBAC', category: 'Admin', path: '/master/users', icon: Users2, keywords: 'employees staff users passwords permissions rbac admin' },
];

const CATEGORY_STYLES = {
  Overview: 'bg-slate-100 text-slate-700',
  Checklist: 'bg-blue-50 text-blue-700',
  Delegation: 'bg-indigo-50 text-indigo-700',
  CRM: 'bg-violet-50 text-violet-700',
  PMS: 'bg-emerald-50 text-emerald-700',
  Admin: 'bg-slate-100 text-slate-700',
};

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Checklist Overdue Alert',
    message: '232 operational checklist occurrences require completion today.',
    category: 'Checklist',
    time: '10m ago',
    unread: true,
    path: '/checklist/occurrences?status=pending',
    tone: 'text-blue-600 bg-blue-50',
  },
  {
    id: 'notif-2',
    title: 'Delegation Follow-up Due',
    message: 'One-off assigned tasks have pending date revisions requiring approval.',
    category: 'Delegation',
    time: '25m ago',
    unread: true,
    path: '/delegation/list?status=overdue',
    tone: 'text-indigo-600 bg-indigo-50',
  },
  {
    id: 'notif-3',
    title: 'Fresh CRM Leads Received',
    message: 'Inbound Meta Ad campaigns generated 4 fresh enquiries ready for routing.',
    category: 'CRM',
    time: '1h ago',
    unread: true,
    path: '/crm/leads',
    tone: 'text-violet-600 bg-violet-50',
  },
  {
    id: 'notif-4',
    title: 'PMS Land Feasibility Submitted',
    message: 'Delhi Highway Gated Pocket (PLT-004) completed pro-forma financial ROI review.',
    category: 'PMS',
    time: '2h ago',
    unread: true,
    path: '/pms/plots',
    tone: 'text-emerald-600 bg-emerald-50',
  },
  {
    id: 'notif-5',
    title: 'Daily Progress DPR Reminder',
    message: 'Stage 8 Construction Execution site log pending for active civil packages.',
    category: 'PMS',
    time: '4h ago',
    unread: false,
    path: '/pms/construction',
    tone: 'text-amber-600 bg-amber-50',
  },
];

export const TopBar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [notifFilter, setNotifFilter] = useState('all');

  const searchContainerRef = useRef(null);
  const menuRef = useRef(null);
  const notifRef = useRef(null);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => n.unread).length;
  }, [notifications]);

  // Filtered search results
  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SEARCHABLE_NAV.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      const matchKeywords = item.keywords.toLowerCase().includes(q);
      return matchTitle || matchCategory || matchKeywords;
    }).slice(0, 7);
  }, [searchQuery]);

  // Filtered notifications
  const displayedNotifications = useMemo(() => {
    if (notifFilter === 'unread') {
      return notifications.filter((n) => n.unread);
    }
    return notifications;
  }, [notifications, notifFilter]);

  // Handle outside clicks to close popups
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificationOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation support
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredResults.length > 0) {
        navigate(filteredResults[0].path);
        setSearchOpen(false);
        setSearchQuery('');
      } else if (searchQuery.trim()) {
        const q = searchQuery.trim();
        if (q.toUpperCase().startsWith('PLT') || q.toUpperCase().startsWith('PRJ')) {
          navigate(`/pms/plots?search=${encodeURIComponent(q)}`);
        } else {
          navigate(`/crm/leads?search=${encodeURIComponent(q)}`);
        }
        setSearchOpen(false);
        setSearchQuery('');
      }
    }
  };

  const handleSelectItem = (path) => {
    navigate(path);
    setSearchOpen(false);
    setSearchQuery('');
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleNotifClick = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    navigate(notif.path);
    setNotificationOpen(false);
  };

  return (
    <header className="h-16 shrink-0 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Mobile Hamburger + Functional Search Input */}
      <div className="flex items-center gap-3 flex-1 min-w-0 mr-3">
        {/* Hamburger Menu on mobile & tablet */}
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Responsive & Functional Global Search */}
        <div className="relative w-full max-w-[200px] sm:max-w-xs md:max-w-sm" ref={searchContainerRef}>
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => {
              if (searchQuery.trim()) setSearchOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('searchPlaceholder', 'Search task, code, leads, projects...')}
            className="w-full bg-slate-50 border border-slate-200 rounded-full pl-8 pr-8 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Quick-Search Results Dropdown Panel */}
          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 top-full mt-1.5 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95">
              <div className="p-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
                <span>Direct Navigation ({filteredResults.length})</span>
                <span className="text-[10px] text-slate-400 lowercase font-normal">Press Enter to open</span>
              </div>

              <div className="max-h-72 overflow-y-auto py-1 divide-y divide-slate-50">
                {filteredResults.length > 0 ? (
                  filteredResults.map((item, idx) => {
                    const Icon = item.icon;
                    const catBadge = CATEGORY_STYLES[item.category] || 'bg-slate-100 text-slate-700';
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectItem(item.path)}
                        className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-brand-50 group-hover:text-brand-600 shrink-0 transition-colors">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-brand-700">
                              {item.title}
                            </p>
                            <span className="text-[10px] text-slate-400 truncate block">
                              {item.path}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${catBadge}`}>
                          {item.category}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No direct matches for <span className="font-semibold text-slate-700">"{searchQuery}"</span>
                  </div>
                )}
              </div>

              {/* Module-Specific Search Jump Links */}
              <div className="p-2 bg-slate-50 border-t border-slate-100 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Query Search Across Modules
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSelectItem(`/crm/leads?search=${encodeURIComponent(searchQuery)}`)}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-violet-300 hover:bg-violet-50/50 text-slate-700 hover:text-violet-700 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">CRM Leads</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectItem(`/pms/plots?search=${encodeURIComponent(searchQuery)}`)}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 hover:text-emerald-700 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">PMS Plots</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectItem(`/delegation/list?search=${encodeURIComponent(searchQuery)}`)}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 hover:text-indigo-700 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">Delegations</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectItem(`/checklist/list?search=${encodeURIComponent(searchQuery)}`)}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">Checklists</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right controls: Language, Notifications, User */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Functional Language Toggle Pill */}
        <div className="hidden sm:flex items-center bg-slate-100 rounded-full p-0.5 text-xs font-medium text-slate-600 border border-slate-200">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-0.5 rounded-full transition-all cursor-pointer font-semibold ${
              lang === 'en'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('hi')}
            className={`px-2.5 py-0.5 rounded-full transition-all cursor-pointer font-semibold ${
              lang === 'hi'
                ? 'bg-white text-brand-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            हिंदी
          </button>
        </div>

        {/* Functional Interactive Notifications Center */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotificationOpen((v) => !v)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            title={t('notifications', 'Notifications')}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-rose-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95">
              {/* Notif Header */}
              <div className="p-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    {t('notifications', 'Notifications')}
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                    <span>{t('markAllRead', 'Mark all read')}</span>
                  </button>
                )}
              </div>

              {/* Notif Tabs */}
              <div className="px-3 py-1.5 border-b border-slate-100 flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setNotifFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    notifFilter === 'all'
                      ? 'bg-slate-200/80 text-slate-900 font-bold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setNotifFilter('unread')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    notifFilter === 'unread'
                      ? 'bg-slate-200/80 text-slate-900 font-bold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Unread ({unreadCount})
                </button>
              </div>

              {/* Notif Items List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {displayedNotifications.length > 0 ? (
                  displayedNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotifClick(notif)}
                      className={`p-3 text-left hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 ${
                        notif.unread ? 'bg-brand-50/30' : ''
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${notif.unread ? 'bg-brand-600' : 'bg-transparent'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {notif.title}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{notif.time}</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                          {notif.message}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${notif.tone}`}>
                            {notif.category}
                          </span>
                          <span className="text-[10px] text-brand-600 font-medium hover:underline inline-flex items-center gap-0.5">
                            <span>Open details</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-slate-500">
                    {t('noNotifications', 'No notifications to display')}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-2 sm:pr-3 py-1.5 rounded-full hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[10px] text-slate-500 font-medium leading-tight">
                {user?.role || 'Staff'}
              </p>
            </div>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-50 animate-in fade-in-50 zoom-in-95">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-50 text-brand-700">
                  <ShieldCheck className="w-3 h-3" />
                  {user?.role}
                </span>
              </div>

              <div className="py-1">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('signOut', 'Sign out')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
