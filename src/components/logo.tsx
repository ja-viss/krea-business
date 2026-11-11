'use client';

import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center p-0 select-none overflow-visible', className)}>
      <div className="flex flex-col items-center justify-center pt-0 mt-0">
        {/* Logotipo Tipográfico Premium v2.2 - Optimizado para Headers Pegados */}
        <span className="text-4xl font-black tracking-tighter text-primary italic transform -skew-x-6 drop-shadow-sm select-none leading-none pt-0">
          KREA
        </span>
        {/* Barra de acento con el color rosa institucional */}
        <div className="h-1 w-12 bg-secondary mt-0 rounded-full self-end mr-1 shadow-lg shadow-secondary/20" />
      </div>
    </div>
  );
}
