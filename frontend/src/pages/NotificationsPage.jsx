import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Filter,
  RefreshCw,
  Building2,
  HardHat,
  CheckSquare,
  ListTodo,
  ShieldAlert,
} from 'lucide-react';
import { axiosClient } from '../api/axiosClient';
import { useLanguage } from '../context/LanguageContext';

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await axiosClient.get('/notifications');
      const items = res?.data?.data || [];
      setNotifications(items);
    } catch (err) {
      // fallback to sensible state if offline
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAllAsRead = async () => {
    try {
      await axiosClient.post('/notifications/mark-read', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const handleNotificationClick = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    navigate(notif.path);
  };

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    if (activeTab === 'unread') return notifications.filter((n) => !n.read);
    if (activeTab === 'high') return notifications.filter((n) => n.severity === 'high');
    if (activeTab === 'checklist') return notifications.filter((n) => n.category === 'Checklist');
    if (activeTab === 'delegation') return notifications.filter((n) => n.category === 'Delegation');
    if (activeTab === 'crm') return notifications.filter((n) => n.category === 'CRM');
    if (activeTab === 'pms') return notifications.filter((n) => n.category === 'PMS');
    return notifications;
  }, [notifications, activeTab]);

  const filterTabs = [
    { id: 'all', label: 'All Alerts', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount, badgeColor: 'bg-rose-500 text-white' },
    { id: 'high', label: 'Overdue & High Risk', count: notifications.filter((n) => n.severity === 'high').length, badgeColor: 'bg-rose-100 text-rose-700' },
    { id: 'checklist', label: 'Checklists', count: notifications.filter((n) => n.category === 'Checklist').length },
    { id: 'delegation', label: 'Delegations', count: notifications.filter((n) => n.category === 'Delegation').length },
    { id: 'crm', label: 'CRM Leads', count: notifications.filter((n) => n.category === 'CRM').length },
    { id: 'pms', label: 'PMS Projects', count: notifications.filter((n) => n.category === 'PMS').length },
  ];

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'Checklist':
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case 'Delegation':
        return <ListTodo className="w-4 h-4 text-indigo-600" />;
      case 'CRM':
        return <Building2 className="w-4 h-4 text-violet-600" />;
      case 'PMS':
        return <HardHat className="w-4 h-4 text-emerald-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto min-w-0">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-brand-50 text-brand-600">
              <Bell className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              System Notifications & Operational Alerts
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Live cross-module notifications across operational checklists, delegation assignments, CRM property inquiries, and PMS construction stage governance.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => fetchNotifications(true)}
            disabled={refreshing}
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Refresh Notifications"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-600' : ''}`} />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark All as Read ({unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200 text-xs">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  tab.badgeColor || (isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600')
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mb-2" />
            <p className="text-xs text-slate-500">Loading system notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-700">All clear!</h3>
            <p className="text-xs text-slate-500 mt-1">
              No notifications matching the selected filter.
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            const isUnread = !notif.read;
            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group ${
                  isUnread
                    ? 'bg-white border-brand-200 shadow-xs hover:border-brand-400'
                    : 'bg-white/80 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      notif.severity === 'high'
                        ? 'bg-rose-50 border-rose-200 text-rose-600'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    {notif.severity === 'high' ? (
                      <AlertTriangle className="w-4.5 h-4.5 text-rose-600" />
                    ) : (
                      getCategoryIcon(notif.category)
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors">
                        {notif.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          notif.tone || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {notif.category}
                      </span>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
                      <span className="flex items-center gap-1 font-medium text-slate-500">
                        <Clock className="w-3 h-3" />
                        <span>{notif.time || 'Today'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="self-end sm:self-center shrink-0 pt-2 sm:pt-0">
                  <button
                    type="button"
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Open Record</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
