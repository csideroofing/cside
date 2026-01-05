import { NavLink, useLocation } from 'react-router-dom';
import { Users, ClipboardList, FileText, FileSignature, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { to: '/leads', icon: Users, label: 'Leads' },
  { to: '/inspections', icon: ClipboardList, label: 'Inspections' },
  { to: '/estimates', icon: FileText, label: 'Estimates' },
  { to: '/contracts', icon: FileSignature, label: 'Contracts' },
];

export function BottomNav() {
  const location = useLocation();
  const { isAdmin } = useAuth();

  const items = isAdmin 
    ? [...navItems, { to: '/settings', icon: Settings, label: 'Settings' }]
    : navItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border pb-safe-bottom">
      <div className="flex items-center justify-around h-16">
        {items.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors touch-target',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs font-medium">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
