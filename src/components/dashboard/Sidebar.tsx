import { LayoutDashboard, Settings, Database, Users, ShoppingCart, LogOut } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { cn } from '@/lib/utils';
import { useDatabase } from '@/contexts/DatabaseContext';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: ShoppingCart, label: 'Vendas', path: '/vendas' },
  { icon: Users, label: 'Clientes', path: '/clientes' },
  { icon: Settings, label: 'Configurações', path: '/configuracoes' },
];

export const Sidebar = () => {
  const { apiBaseUrl } = useDatabase();
  const { user, logout } = useAuth();
  const displayUrl = apiBaseUrl.replace(/^https?:\/\//, '');

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card/50 backdrop-blur-xl border-r border-border flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Database className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">BimerDash</h1>
            <p className="text-xs text-muted-foreground">SQL Server Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                activeClassName="bg-primary/10 text-primary"
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer Session and API Info */}
      <div className="p-4 border-t border-border space-y-3">
        {/* Logged in User session */}
        {user && (
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border/40">
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center border border-primary/20 text-xs font-bold text-primary shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-foreground truncate">{user.name}</p>
                <p className="text-[10px] text-muted-foreground/75 capitalize">{user.role}</p>
              </div>
            </div>
            <button 
              onClick={logout} 
              title="Sair do Painel"
              className="p-1.5 rounded-lg hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* API Connection monitor */}
        <div className="glass-card p-3">
          <p className="text-[10px] text-muted-foreground/75 mb-1.5 uppercase tracking-wider">API Endpoint</p>
          <p className="text-xs text-foreground font-mono truncate">{displayUrl}</p>
        </div>
      </div>
    </aside>
  );
};
