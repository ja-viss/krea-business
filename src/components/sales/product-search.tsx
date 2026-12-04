'use client';

import { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Search, Zap, Package } from 'lucide-react';
import type { IProduct } from '@/models/Product';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ProductSearchProps {
  onProductSelect: (product: IProduct, quantity?: number) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function ProductSearch({ onProductSelect, inputRef }: ProductSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  
  const [multiplier, setMultiplier] = useState<number>(1);

  useEffect(() => {
    const fetchProducts = async () => {
      let searchQuery = query;
      if (query.includes('*')) {
          const parts = query.split('*');
          const qty = parseInt(parts[0]);
          if (!isNaN(qty)) {
              setMultiplier(qty);
              searchQuery = parts[1] || '';
          }
      } else {
          setMultiplier(1);
      }

      if (searchQuery.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const storeId = localStorage.getItem('storeId');
        // Optimización: Usar endpoint de búsqueda rápida si existe, sino el general filtrado
        const response = await fetch(`/api/products?storeId=${storeId}&search=${encodeURIComponent(searchQuery)}`);
        if (response.ok) {
          const data = await response.json();
          setResults(data);
        } else {
          setResults([]);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    // Debounce ultra-rápido de 100ms para una sensación instantánea
    const debounce = setTimeout(fetchProducts, 100);
    return () => clearTimeout(debounce);
  }, [query]);
  
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setResults([]);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [searchContainerRef]);

  const handleSelect = (product: IProduct) => {
    onProductSelect(product, multiplier);
    setQuery('');
    setResults([]);
    setMultiplier(1);
    // Devolver foco al input para escaneo continuo
    inputRef?.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && results.length > 0) {
          e.preventDefault();
          handleSelect(results[0]);
      }
  };

  return (
    <div className="relative" ref={searchContainerRef}>
      <div className="flex gap-2">
        <div className='relative flex-grow'>
            <div className='absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2'>
                <Search className="h-4 w-4 text-muted-foreground" />
                {multiplier > 1 && (
                    <Badge variant="outline" className='bg-primary/10 text-primary border-primary/20 h-6 font-black text-[10px]'>
                        {multiplier}x
                    </Badge>
                )}
            </div>
            <Input
                ref={inputRef}
                placeholder="Escanea o busca producto (ej: 12*Harina)..."
                className={cn(
                    "h-12 text-lg font-bold transition-all border-2 border-slate-200 focus:border-primary shadow-sm",
                    multiplier > 1 ? "pl-16" : "pl-10"
                )}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
            />
            {loading && (
                <div className='absolute right-4 top-1/2 -translate-y-1/2'>
                    <Zap className='h-4 w-4 text-primary animate-pulse fill-primary' />
                </div>
            )}
        </div>
      </div>

      {(results.length > 0) && (
        <div className="absolute top-full mt-2 w-full rounded-2xl border-4 border-black bg-white shadow-[0_20px_50px_rgba(0,0,0,0.2)] z-[120] overflow-hidden animate-in fade-in slide-in-from-top-2">
          <ul className="max-h-80 overflow-y-auto">
            {results.map((product, idx) => (
              <li
                key={String(product._id)}
                className={cn(
                    "p-4 border-b last:border-0 cursor-pointer flex justify-between items-center transition-all",
                    idx === 0 ? "bg-slate-50 border-l-[6px] border-l-primary" : "hover:bg-slate-50"
                )}
                onClick={() => handleSelect(product)}
              >
                <div className='flex items-center gap-4'>
                    <div className='h-14 w-14 rounded-xl bg-slate-100 relative overflow-hidden shrink-0 border-2'>
                        {product.imageUrl ? (
                            <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="56px" unoptimized />
                        ) : (
                            <div className='flex h-full w-full items-center justify-center opacity-20'>
                                <Package className='h-7 w-7' />
                            </div>
                        )}
                    </div>
                    <div className='flex flex-col'>
                        <span className="font-black uppercase text-[13px] leading-tight line-clamp-1 text-slate-900">{product.name}</span>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="text-[10px] text-muted-foreground font-mono uppercase">
                                Stock: <span className={cn("font-black", product.stock < product.minStock ? "text-red-600" : "text-green-600")}>{product.stock}</span>
                            </span>
                            <Badge variant="outline" className="text-[9px] font-black bg-muted px-2 py-0 h-4 uppercase">{product.category}</Badge>
                        </div>
                    </div>
                </div>
                <div className='text-right shrink-0'>
                    <div className='flex flex-col items-end'>
                        <span className='font-black text-black text-lg tracking-tighter'>Bs. {product.price.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</span>
                        <span className='text-[9px] font-bold text-muted-foreground uppercase opacity-60'>P.V.P</span>
                    </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
