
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
            const width = 300;
            const height = ticketRef.current.offsetHeight;

            const dataUrl = await toPng(ticketRef.current, { 
                quality: 1.0,
                backgroundColor: '#ffffff',
                pixelRatio: 3,
                fontEmbedCSS: '',
                width: width,
                height: height,
                style: { margin: '0', padding: '0', transform: 'none', borderRadius: '0' }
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
            toast({ variant: 'destructive', title: "Error de captura", description: "Intenta tomar una captura de pantalla manual." });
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
        <div className="fixed inset-0 z-[100] bg-slate-100 flex flex-col overflow-y-auto print:bg-white print:static print:inset-auto" style={{ fontFamily: 'Arial, sans-serif' }}>
            
            <div className="w-full bg-white border-b-2 border-black px-4 h-16 flex items-center justify-between shrink-0 print:hidden sticky top-0 z-50 shadow-md">
                <Button variant="ghost" onClick={() => router.push('/sales')} className="font-black text-[11px] uppercase text-black px-3 border-2 border-transparent hover:border-black rounded-xl">
                    <ArrowLeft className="mr-2 h-5 w-5" /> <span className="hidden xs:inline">Volver al Panel</span>
                </Button>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-10 px-4 font-black uppercase text-[11px] rounded-xl border-2 border-black bg-white" onClick={() => window.print()}>
                        <Printer className="mr-2 h-5 w-5" /> <span className="hidden sm:inline">Imprimir</span>
                    </Button>
                    <Button 
                        size="sm"
                        onClick={handleShare}
                        disabled={isSharing}
                        className="h-10 px-4 font-black uppercase text-[11px] rounded-xl bg-black text-white hover:bg-slate-800 shadow-xl"
                    >
                        {isSharing ? <Loader2 className="animate-spin h-5 w-5" /> : <Share2 className="mr-2 h-5 w-5" />} 
                        <span>Compartir</span>
                    </Button>
                </div>
            </div>

            <main className="flex-1 p-4 flex justify-center items-start print:p-0 print:block">
                {/* TICKET DIGITAL REFORZADO - ESTILO TEXTO PLANO REMARCADO */}
                <Card 
                    ref={ticketRef}
                    className="w-[300px] p-4 pt-2 border-4 border-black shadow-2xl print:shadow-none print:p-0 print:w-[58mm] print:border-none bg-white text-black rounded-none mx-auto overflow-visible"
                    style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
                >
                    
                    {/* CABECERA CON BORDE REFORZADO */}
                    <div className="flex flex-col items-center text-center mb-2 border-b-4 border-black pb-2">
                        <div className="mb-0 scale-75 origin-top h-10">
                            <Logo />
                        </div>
                        <h1 className="text-[13px] font-black uppercase leading-tight mt-1">
                            {store?.name || 'KREA BUSINESS'}
                        </h1>
                        <p className="text-[10px] font-black leading-none mt-1">
                            RIF: {store?.rif || 'J-00000000-0'}
                        </p>
                        <p className="text-[8px] font-bold leading-tight mt-1 opacity-80 uppercase">
                            {store?.address || 'Dirección no especificada'}
                        </p>
                    </div>

                    {/* DATOS DE VENTA SÓLIDOS - CUADRO DE HONOR */}
                    <div className="mb-2 border-b-4 border-black pb-2 bg-slate-50 p-2">
                        <p className="text-[11px] font-black uppercase leading-none text-center tracking-tighter">NOTA DE ENTREGA</p>
                        <p className="text-[14px] font-black leading-none text-center mt-1">Nº {String(sale.invoiceNumber).padStart(8, '0')}</p>
                        <div className="flex justify-between items-center mt-2 px-1 text-[9px] font-black uppercase bg-black text-white p-1">
                            <span>{format(parseISO(String(sale.createdAt)), "dd/MM/yyyy")}</span>
                            <span>{format(parseISO(String(sale.createdAt)), "HH:mm")}</span>
                        </div>
                    </div>

                    {/* CLIENTE - TEXTO PLANO REMARCADO */}
                    <div className="mb-3 px-1 leading-tight">
                        <span className="text-[8px] font-black uppercase opacity-60 block">RECEPTOR:</span>
                        <span className="text-[11px] font-black uppercase block leading-none py-0.5 border-b border-black">{sale.customerName}</span>
                        <span className="text-[9px] font-bold font-mono mt-1 block">ID/RIF: {sale.customer?.idNumber || 'V-00000000'}</span>
                    </div>

                    {/* LISTADO DE PRODUCTOS - TABLA DE ALTO CONTRASTE */}
                    <div className="mb-3">
                        <div className="flex justify-between border-b-2 border-black pb-1 mb-1 px-1 text-[8px] font-black uppercase">
                            <span>DESCRIPCIÓN</span>
                            <span>TOTAL</span>
                        </div>
                        <div className="space-y-2">
                            {sale.items.map((item: any, idx: number) => (
                                <div key={idx} className="flex flex-col px-1 pb-1 border-b border-slate-200 last:border-0">
                                    <div className="flex justify-between items-start gap-2">
                                        <span className="text-[10px] font-black uppercase leading-none flex-1">{item.name}</span>
                                        <span className="text-[10px] font-black shrink-0">Bs. {formatCurrency(item.price * item.quantity)}</span>
                                    </div>
                                    <div className="flex justify-between text-[9px] font-bold leading-none mt-1">
                                        <span>{item.quantity} x {formatCurrency(item.price)}</span>
                                        {item.taxRate === 0 && <span className="text-[7px] font-black border border-black px-1 rounded-sm">E</span>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* TOTALES - REMARCADO TIPO FACTURA FISCAL */}
                    <div className="pt-2 border-t-4 border-black px-1 leading-tight space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-black uppercase">
                            <span>SUBTOTAL GENERAL</span>
                            <span>{formatCurrency((sale.subtotals?.general || 0) + (sale.subtotals?.exempt || 0))}</span>
                        </div>
                        {sale.taxDetails?.general > 0 && (
                            <div className="flex justify-between items-center text-[9px] font-black uppercase">
                                <span>IVA (16.00%)</span>
                                <span>{formatCurrency(sale.taxDetails.general)}</span>
                            </div>
                        )}
                        
                        {/* TOTAL EN NEGRO PURO TAMAÑO XL */}
                        <div className="flex justify-between items-center py-2 bg-black text-white px-2 mt-1">
                            <span className="text-[12px] font-black uppercase italic">TOTAL</span>
                            <span className="text-[20px] font-black tracking-tighter leading-none">Bs. {formatCurrency(sale.totalAmount)}</span>
                        </div>

                        {/* REFERENCIA MULTIMONEDA - TEXTO PLANO */}
                        <div className="pt-2 border-t-2 border-dashed border-black mt-1 space-y-1">
                            <div className="flex justify-between items-center">
                                <span className="text-[9px] font-black uppercase">REF. USD (BCV)</span>
                                <span className="text-[12px] font-black">$ {(sale.totalAmount / (tasaBcv || 1)).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-[8px] font-bold uppercase opacity-60">TASA DEL DIA:</span>
                                <span className="text-[8px] font-bold">Bs. {tasaBcv.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* PIE DE PÁGINA REFORZADO - AVISO LEGAL */}
                    <div className="mt-4 text-center border-t-2 border-black pt-2 pb-1">
                        <div className="border-2 border-black p-1 mb-2">
                            <p className="text-[10px] font-black uppercase leading-tight italic">
                                ESTE DOCUMENTO NO ES VÁLIDO<br/>PARA EFECTOS FISCALES.
                            </p>
                        </div>
                        <p className="text-[9px] font-black uppercase">*** GRACIAS POR SU COMPRA ***</p>
                        <p className="text-[7px] font-bold uppercase mt-1 tracking-widest opacity-40">
                            Powered by Krea Suite v2.0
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
                    header, nav, aside, button, .print\\:hidden, .bottom-nav { 
                        display: none !important; 
                    }
                    main { 
                        padding: 0 !important; 
                        margin: 0 !important; 
                        width: 58mm !important; 
                        display: block !important;
                    }
                }
            `}</style>
        </div>
    );
}
