import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Calendar,
  Users,
  Building2,
  ShieldAlert,
  CheckCheck,
  X,
  Clock,
  Sparkles,
  ExternalLink,
  MessageSquare,
  KeyRound
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppNotification, NotificationType } from '../../types';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tabId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateTab
}) => {
  const { notifications, markNotificationRead, markAllNotificationsRead, notificationCount } = useApp();
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'bookings' | 'leads' | 'system'>('all');

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'unread') return !n.read;
    if (activeFilter === 'bookings') return n.type === 'booking_created' || n.type === 'booking_completed';
    if (activeFilter === 'leads') return n.type === 'lead_added';
    if (activeFilter === 'system') return n.type === 'system_auth' || n.type === 'inventory_added' || n.type === 'project_added';
    return true;
  });

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'booking_created':
        return <Calendar className="w-4 h-4 text-amber-500" />;
      case 'booking_completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'lead_added':
        return <Users className="w-4 h-4 text-brand-500" />;
      case 'inventory_added':
      case 'project_added':
        return <Building2 className="w-4 h-4 text-sky-500" />;
      case 'system_auth':
        return <KeyRound className="w-4 h-4 text-purple-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-indigo-500" />;
    }
  };

  const getNotificationBg = (type: NotificationType, read: boolean) => {
    if (read) return 'bg-slate-50/50 dark:bg-slate-900/30 border-slate-200/50 dark:border-slate-800/40 opacity-75';
    switch (type) {
      case 'booking_created':
        return 'bg-amber-500/5 border-amber-500/20 dark:bg-amber-500/10';
      case 'booking_completed':
        return 'bg-emerald-500/5 border-emerald-500/20 dark:bg-emerald-500/10';
      case 'lead_added':
        return 'bg-brand-500/5 border-brand-500/20 dark:bg-brand-500/10';
      case 'inventory_added':
      case 'project_added':
        return 'bg-sky-500/5 border-sky-500/20 dark:bg-sky-500/10';
      case 'system_auth':
        return 'bg-purple-500/5 border-purple-500/20 dark:bg-purple-500/10';
      default:
        return 'bg-indigo-500/5 border-indigo-500/20 dark:bg-indigo-500/10';
    }
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffSecs < 60) return 'Just now';
      if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
      if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
      if (diffSecs < 172800) return 'Yesterday';
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch (e) {
      return 'Recently';
    }
  };

  const handleNotificationClick = (notif: AppNotification) => {
    if (!notif.read) {
      markNotificationRead(notif.id);
    }
    if (notif.linkPath && onNavigateTab) {
      onNavigateTab(notif.linkPath);
      onClose();
    }
  };

  return (
    <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-96 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 transition-all">
      
      {/* Header */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              Notifications
              {notificationCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-xs">
                  {notificationCount} New
                </span>
              )}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Real-time property sales & booking alerts</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {notificationCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              title="Mark all as read"
              className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition flex items-center gap-1 text-[11px] font-semibold"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Mark Read</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/60 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: `Unread (${notificationCount})` },
          { id: 'bookings', label: 'Bookings' },
          { id: 'leads', label: 'Leads' },
          { id: 'system', label: 'System' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id as any)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition ${
              activeFilter === tab.id
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notification Stream */}
      <div className="max-h-[380px] overflow-y-auto p-2 space-y-1.5">
        {filteredNotifications.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">All caught up!</p>
            <p className="text-[10px] text-slate-400">No notifications in this filter category.</p>
          </div>
        ) : (
          filteredNotifications.map(notif => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-3 rounded-2xl border transition-all cursor-pointer group relative flex items-start gap-3 ${getNotificationBg(
                notif.type,
                notif.read
              )}`}
            >
              <div className="p-2 rounded-xl bg-white dark:bg-slate-950 shadow-xs shrink-0 mt-0.5">
                {getNotificationIcon(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-slate-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400">
                    {notif.title}
                  </h4>
                  <span className="text-[9px] text-slate-400 font-medium shrink-0 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {formatRelativeTime(notif.createdAt)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium mt-0.5 line-clamp-2 leading-tight">
                  {notif.message}
                </p>
                {notif.linkPath && (
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold text-brand-600 dark:text-brand-400 mt-1.5 group-hover:underline">
                    View details <ExternalLink className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>

              {!notif.read && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0 mt-1.5" />
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-2.5 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>Showing {filteredNotifications.length} items</span>
        <button
          onClick={markAllNotificationsRead}
          className="font-bold text-brand-600 dark:text-brand-400 hover:underline"
        >
          Clear all unread badges
        </button>
      </div>
    </div>
  );
};
