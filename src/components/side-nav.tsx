'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navLinks, type NavLink } from '@/lib/nav-links';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ShieldAlert, Zap, Loader2 } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';

export function SideNav() {
  const pathname = usePathname();
  const { toast } = useToast();
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [enabledModules, setEnabledModules] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [isMaintenanceActive, setIsMaintenanceActive] = useState(false);
  const [isTogglingMaintenance, setIsTogglingMaintenance] = useState(false);

  useEffect(() => {
    setIsGlobalAdmin(localStorage.getItem('isGlobalAdmin') === 'true');
    setUserRole(localStorage.getItem('userRole'));
    const modulesRaw = localStorage.getItem('enabledModules');
    if (modulesRaw) {
        setEnabledModules(JSON.parse(modulesRaw));
    }
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // FILTRADO DE SEGURIDAD POR ROL Y MÓDULOS
  const filteredLinks = navLinks.filter(link => {
    // 1. Acceso de Super Desarrollador (Global)
    if (isGlobalAdmin) {
      return link.isGlobal === true;
    }

    // 2. Ocultar links globales para usuarios de tienda
    if (link.isGlobal) return false;

    // 3. REGLA MAESTRA: El Administrador Principal VE TODO lo que no sea Global
    if (userRole === 'Administrador Principal') {
        return true;
    }

    // 4. Para otros cargos, validar roles permitidos
    const hasRoleAccess = link.roles.includes(userRole || '');
    if (!hasRoleAccess) return false;

    // 5. Validar Feature Flags de la empresa
    if (link.moduleKey && enabledModules) {
        if (enabledModules[link.moduleKey] === false) return false;
    }

    return true;
  });

  const categories = Array.from(new Set(filteredLinks.map(l => l.category || 'General')));

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full justify-between py-4">
        <nav className="flex flex-col gap-6 px-4">
            {categories.map(category => (
                <div key={category} className="space-y-1">
                    <p className="px-3 text-[10px] font-black uppercase tracking-wider text-muted-foreground/60 mb-2 group-data-[collapsible=icon]:hidden">
                        {category}
                    </p>
                    <div className="space-y-1">
                        {filteredLinks
                            .filter(link => (link.category || 'General') === category)
                            .map((link: NavLink) => {
                                const isActive = pathname === link.href;
                                return (
                                    <Tooltip key={`${link.href}-${link.label}`}>
                                    <TooltipTrigger asChild>
                                        <Link
                                        href={link.href}
                                        className={cn(
                                            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-primary/5',
                                            isActive && 'bg-primary/10 text-primary font-black border-l-4 border-primary rounded-l-none'
                                        )}
                                        >
                                        <link.icon className={cn("h-4 w-4 shrink-0", isActive && "text-primary")} />
                                        <span className={cn("text-xs font-bold uppercase tracking-tight truncate group-data-[collapsible=icon]:hidden", isActive && "font-black")}>{link.label}</span>
                                        </Link>
                                    </TooltipTrigger>
                                    </Tooltip>
                                );
                            })}
                    </div>
                </div>
            ))}
        </nav>
      </div>
    </TooltipProvider>
  );
}
