'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, ClipboardList, Sparkles, BookOpen, Settings } from 'lucide-react';
import clsx from 'clsx';

const NAV_ITEMS = [
  { href: '/',            label: 'Home',               icon: Home },
  { href: '/groups',      label: 'My Groups',          icon: Users },
  { href: '/assignments', label: 'Assignments',         icon: ClipboardList },
  { href: '/toolkit',     label: "AI Teacher's Toolkit",icon: Sparkles },
  { href: '/library',     label: 'My Library',         icon: BookOpen },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-[260px] bg-white border-r border-gray-100 flex flex-col z-30">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ background: 'linear-gradient(135deg, #E85D2B, #c2410c)' }}>
            <span className="text-white font-bold text-sm">V</span>
          </div>
          <span className="text-[15px] font-bold text-gray-900">VedaAI</span>
        </Link>
      </div>

      {/* Create Button */}
      <div className="px-4 pt-4 pb-2">
        <Link
          href="/assignments/create"
          className="flex items-center gap-2 w-full px-4 py-2.5 rounded-full text-white text-sm font-medium transition-all active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg, #E85D2B, #c2410c)', boxShadow: '0 4px 12px rgba(232, 93, 43, 0.3)' }}
        >
          <Sparkles size={14} />
          Create Assignment
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all mb-0.5',
                active
                  ? 'bg-gray-100 text-gray-900 font-medium'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              )}
            >
              <Icon size={16} className={active ? 'text-gray-700' : 'text-gray-400'} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-gray-100">
        <Link
          href="/settings"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-all mb-2"
        >
          <Settings size={16} className="text-gray-400" />
          Settings
        </Link>
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-50">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">D</span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-800 truncate">Delhi Public School</p>
            <p className="text-xs text-gray-400 truncate">Bokaro Steel City</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
