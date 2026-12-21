import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCog, X, ChevronRight } from 'lucide-react';
import { DEMO_ROLE_LIST, ROLE_DEFINITIONS } from '../../config/roles';
import { useNexoStore } from '../../stores/useNexoStore';

export const DemoRoleSwitcher: React.FC = () => {
  const [open, setOpen] = useState(false);
  const activeRole = useNexoStore((s) => s.activeRole);
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const flag = useNexoStore((s) => s.db.featureFlags.find((f) => f.key === 'demo_role_switcher'));
  const navigate = useNavigate();

  if (flag && !flag.enabled) return null;

  const current = ROLE_DEFINITIONS[activeRole];

  return (
    <div className="no-print fixed bottom-4 right-4 z-[80]">
      {open ? (
        <div className="w-[300px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg shadow-md overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#081B33] text-white">
            <div>
              <p className="text-xs font-semibold">Demo Role Switcher</p>
              <p className="text-[11px] text-slate-300">Chỉ dùng kiểm thử V1.0 (không dùng Production)</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 text-slate-300 hover:text-white"
              aria-label="Đóng bảng chọn vai trò"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {DEMO_ROLE_LIST.map((r) => {
              const active = r.key === activeRole;
              return (
                <button
                  key={r.key}
                  onClick={() => {
                    setActiveRole(r.key);
                    setOpen(false);
                    navigate(r.defaultRoute);
                  }}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-[#EFF5FF] dark:bg-slate-800 text-[#155EEF] dark:text-[#60A5FA]'
                      : 'hover:bg-[#F7F9FC] dark:hover:bg-slate-800/60 text-[#344054] dark:text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{r.label}</p>
                    <p className="text-[11px] text-[#667085] dark:text-slate-400 truncate">{r.defaultRoute}</p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#081B33] hover:bg-[#155EEF] rounded-md border border-slate-700 transition-colors whitespace-nowrap"
          aria-label="Mở trình chuyển vai trò Demo"
        >
          <UserCog className="w-4 h-4 text-[#00B8A9]" />
          <span>Demo: {current.label}</span>
        </button>
      )}
    </div>
  );
};
