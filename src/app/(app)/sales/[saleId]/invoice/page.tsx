
'use client';

import { useEffect, useState, use, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
    AlertTriangle, 
    Printer, 
    ArrowLeft, 
    Share2, 
    Loader2 
} from 'lucide-react';
import { useExchangeRates } from '@/hooks/use-exchange-rates';
import { format, parseISO } from 'date-fns';
import { Logo } from '@/components/logo';
import { toPng } from 'html-to-image';
import { useToast } from '@/hooks/use-toast';

export default function InvoicePage({ params }: { params: Promise<{ saleId: string }> }) {
    const router = useRouter();
    const { saleId } = use(params);
    const searchParams = useSearchParams();
    const autoPrint = searchParams.get('print') === 'true';
    const { toast } = useToast();
    const ticketRef = useRef<HTMLDivElement>(null);

    const [sale, setSale] = useState<any>(null);
    const [store, setStore] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { rates } = useExchangeRates();

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const storeId = localStorage.getItem('storeId');
                
                const [saleRes, storeRes] = await Promise.all([
                    fetch(`/api/sales/${saleId}?storeId=${storeId}`),
                    fetch(`/api/settings/store?storeId=${storeId}`)
                ]);

                if (!saleRes.ok) {
                    const errData = await saleRes.json();
                    throw new Error(errData.message || 'No se pudo encontrar el documento.');
                }
                
                setSale(await saleRes.json());
                if (storeRes.ok) setStore(await storeRes.json());

            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [saleId]);

    useEffect(() => {
        if (!loading && sale && autoPrint) {
            const timer = setTimeout(() => window.print(), 500);
            return () => clearTimeout(timer);
        }
    }, [loading, sale, autoPrint]);
    
    const handleShare = async () => {
        if (!ticketRef.current || !sale) return;
        setIsSharing(true);
        try {
            // Calculamos dimensiones exactas para evitar bordes blancos
            const width = 300;
            const height = ticketRef.current.offsetHeight;

            const dataUrl = await toPng(ticketRef.current, { 
                quality: 1.0,
                backgroundColor: '#ffffff',
                pixelRatio: 3,
                fontEmbedCSS: '',
                width: width,
                height: height,
                style: {
                    margin: '0',
                    padding: '0',
                    transform: 'none',
                    borderRadius: '0',
                }
            });
            
            const blob = await (await fetch(dataUrl)).blob();
            const file = new File([blob], `ticket-krea-${sale.invoiceNumber}.png`, { type: 'image/png' });

            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: `Nota de Entrega ${sale.invoiceNumber}`,
                    text: `Comprobante de despacho - ${store?.name || 'Krea Business'}.`,
                });
            } else {
                const link = document.createElement('a');
                link.download = `nota-entrega-${sale.invoiceNumber}.png`;
                link.href = dataUrl;
                link.click();
                toast({ title: "Imagen descargada", description: "Compártela manualmente con tu cliente." });
            }
        } catch (err: any) {
            console.error('Error sharing invoice:', err);
            toast({ 
                variant: 'destructive', 
                title: "Error de captura", 
                description: "Intenta tomar una captura de pantalla manual." 
            });
        } finally {
            setIsSharing(false);
        }
    };

    const formatCurrency = (value: number) => 
        new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

    if (loading) return (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center gap-4">
            <Loader2 className="animate-spin h-10 w-10 text-primary" />
            <p className="text-[10px] font-black uppercase tracking-widest text-black">Generando Ticket...</p>
        </div>
    );

    if (error) return (
        <div className="fixed inset-0 z-[100] bg-white p-8 space-y-4 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-2">
                <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
            <h2 className="text-xl font-black uppercase tracking-tighter text-black">Documento no hallado</h2>
            <p className="text-xs text-black max-w-xs">{error}</p>
            <Button onClick={() => router.push('/sales')} className="rounded-xl font-black uppercase mt-4">
                <ArrowLeft className='mr-2 h-4 w-4' />Volver a Ventas
            </Button>
        </div>
    );
    
    if (!sale) return null;
    const tasaBcv = rates.usd?.usd || 0;
    
    return (
        <div className="fixed inset-0 z-[100] bg-slate-50 flex flex-col overflow-y-auto print:bg-white print:static print:inset-auto" style={{ fontFamily: 'Arial, sans-serif' }}>
            
            {/* BARRA DE ACCIONES RESPONSIVA */}
            <div className="w-full bg-white border-b px-4 h-14 flex items-center justify-between shrink-0 print:hidden sticky top-0 z-50 shadow-sm">
                <Button variant="ghost" onClick={() => router.push('/sales')} className="font-black text-[10px] uppercase text-black px-2">
                    <ArrowLeft className="mr-1 h-4 w-4" /> <span className="hidden xs:inline">Volver</span>
                </Button>
                <div className="flex gap-1 md:gap-2">
                    <Button variant="outline" size="sm" className="h-9 px-3 font-black uppercase text-[10px] rounded-lg border-2 border-black" onClick={() => window.print()}>
                        <Printer className="mr-1 h-4 w-4" /> <span className="hidden sm:inline">Imprimir</span>
                    </Button>
                    <Button 
                        size="sm"
                        onClick={handleShare}
                        disabled={isSharing}
                        className="h-9 px-3 font-black uppercase text-[10px] rounded-lg bg-black text-white hover:bg-slate-800"
                    >
                        {isSharing ? <Loader2 className="animate-spin h-4 w-4" /> : <Share2 className="mr-1 h-4 w-4" />} 
                        <span>Enviar <span className="hidden sm:inline">WhatsApp</span></span>
                    </Button>
                </div>
            </div>

            <main className="flex-1 p-2 flex justify-center items-start print:p-0 print:block">
                {/* TICKET DIGITAL ULTRA-COMPACTO (ARIAL + BLACK TEXT) */}
                <Card 
                    ref={ticketRef}
                    className="w-[300px] p-2 pt-0 border-none shadow-none print:shadow-none print:p-0 print:w-[58mm] bg-white text-black rounded-none mx-auto overflow-visible"
                    style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
                >
                    
                    {/* CABECERA PEGADA AL TOPE */}
                    <div className="flex flex-col items-center text-center mb-1 pt-0">
                        <div className="mb-0 scale-50 origin-top h-8 -mt-2">
                            <Logo />
                        </div>
                        <h1 className="text-[10px] font-black uppercase leading-none mb-0.5">
                            {store?.name || 'KREA BUSINESS'}
                        </h1>
                        <p className="text-[8px] font-bold leading-none">
                            RIF: {store?.rif || 'J-00000000-0'}
                        </p>
                    </div>

                    {/* DATOS DE VENTA SÓLIDOS */}
                    <div className="mb-1 border-y border-black py-1">
                        <p className="text-[9px] font-black uppercase leading-none text-center">NOTA ENTREGA: {String(sale.invoiceNumber).padStart(6, '0')}</p>
                        <div className="flex justify-between items-center mt-1 px-0.5 text-[8px] font-black uppercase leading-none">
                            <span>{format(parseISO(String(sale.createdAt)), "dd/MM/yy")}</span>
                            <span>{format(parseISO(String(sale.createdAt)), "HH:mm")}</span>
                        </div>
                    </div>

                    {/* CLIENTE */}
                    <div className="pb-1 mb-1 px-0.5 leading-none border-b border-dashed border-black">
                        <span className="text-[9px] font-black uppercase block truncate">{sale.customerName}</span>
                        <span className="text-[8px] font-bold font-mono">{sale.customer?.idNumber || 'V-00000000'}</span>
                    </div>

                    {/* LISTADO DE PRODUCTOS - TODO EN NEGRO */}
                    <div className="mb-1">
                        <div className="flex justify-between border-b border-black pb-0.5 mb-1 px-0.5 text-[7px] font-black uppercase">
                            <span>PRODUCTO</span>
                            <span>TOTAL</span>
                        </div>
                        <div className="space-y-1">
                            {sale.items.map((item: any, idx: number) => (
                                <div key={idx} className="flex flex-col px-0.5 pb-0.5 border-b border-slate-100 last:border-0">
                                    <div className="flex justify-between items-start gap-1">
                                        <span className="text-[9px] font-bold uppercase leading-tight flex-1">{item.name}</span>
                                        <span className="text-[9px] font-black shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                                    </div>
                                    <div className="flex justify-between text-[8px] font-bold leading-none mt-0.5">
                                        <span>CANT: <span className="font-black">{item.quantity}</span></span>
                                        <span className="font-black">x {formatCurrency(item.price)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* RESUMEN FINANCIERO CORTO */}
                    <div className="pt-1 border-t border-black px-0.5 leading-tight space-y-0.5">
                        <div className="flex justify-between items-center text-[8px] font-black uppercase">
                            <span>SUBTOTAL</span>
                            <span>{formatCurrency((sale.subtotals?.general || 0) + (sale.subtotals?.exempt || 0))}</span>
                        </div>
                        <div className="flex justify-between items-end py-0.5">
                            <span className="text-[10px] font-black uppercase">TOTAL Bs.</span>
                            <span className="text-xl font-black tracking-tighter leading-none">{formatCurrency(sale.totalAmount)}</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t border-dashed border-black">
                            <span className="text-[8px] font-black uppercase">REF. USD (BCV)</span>
                            <span className="text-[10px] font-black">$ {(sale.totalAmount / (tasaBcv || 1)).toFixed(2)}</span>
                        </div>
                    </div>

                    {/* PIE DE PÁGINA REFORZADO */}
                    <div className="mt-2 text-center pb-1">
                        <div className="border-2 border-black p-1 mx-0.5">
                            <p className="text-[9px] font-black uppercase leading-tight">
                                ESTE DOCUMENTO NO ES VÁLIDO<br/>COMO FACTURA FISCAL.
                            </p>
                        </div>
                        <p className="text-[7px] font-black uppercase mt-1 italic">
                            KREA BUSINESS SUITE
                        </p>
                    </div>
                </Card>
            </main>

            <style jsx global>{`
                @media print {
                    @page { 
                        margin: 0; 
                        size: 58mm auto; 
                    }
                    body { 
                        background: white !important; 
                        padding: 0 !important; 
                        margin: 0 !important; 
                        width: 58mm;
                        -webkit-print-color-adjust: exact;
                        color: black !important;
                    }
                    header, nav, aside, button, .print\\:hidden { 
                        display: none !important; 
                    }
                    main { 
                        padding: 0 !important; 
                        margin: 0 !important; 
                        width: 58mm !important; 
                        display: block !important;
                    }
                    .bottom-nav { display: none !important; }
                }
            `}</style>
        </div>
    );
}
