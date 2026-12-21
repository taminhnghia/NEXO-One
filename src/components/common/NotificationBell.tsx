import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate } from '../../utils/format';

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const notifications = useNexoStore((s) => s.db.notifications);
  const markAll = useNexoStore((s) => s.markAllNotificationsRead);
  const markOne = useNexoStore((s) => s.markNotificationRead);
  const navigate = useNavigate();

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 text-[#344054] dark:text-slate-300 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 rounded-md transition-colors"
        aria-label="Thông báo"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-semibold bg-[#DC2626] text-white rounded-full flex items-center justify-center font-mono tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-[320px] max-w-[90vw] z-50 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg shadow-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E4E7EC] dark:border-slate-700">
              <span className="text-xs font-semibold text-[#101828] dark:text-white">Thông báo ({unread} chưa đọc)</span>
              <button
                onClick={markAll}
                className="inline-flex items-center gap-1 text-xs text-[#155EEF] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Đọc tất cả
              </button>
            </div>
            <div className="max-h-[300px] overflow-y-auto divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {notifications.length === 0 ? (
                <p className="p-4 text-xs text-[#667085] text-center">Chưa có thông báo mới.</p>
              ) : (
                notifications.slice(0, 12).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markOne(n.id);
                      setOpen(false);
                      if (n.link) navigate(n.link);
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 ${
                      !n.isRead ? 'bg-[#EFF5FF]/60 dark:bg-slate-800/50' : ''
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#101828] dark:text-white">{n.title}</p>
                    <p className="text-xs text-[#667085] dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[11px] text-[#667085] mt-1">
                      {formatDate(n.createdAt)} · {n.channel === 'in_app' ? 'In-app' : 'Mô phỏng'}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
