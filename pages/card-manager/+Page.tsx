import React, { useState, useEffect, useRef } from 'react';
import { CreditCard, DollarSign, PieChart, History, Plus, Trash2, Save, ArrowRight, CheckCircle, TrendingUp, Sparkles, Brain, Lightbulb, X, Loader2, FileText, Upload, AlertCircle, Edit, Ban, Calendar, BarChart3 } from 'lucide-react';

// --- Tipos de Datos ---
type Card = {
    id: string;
    name: string;
    bank: string;
    color: string;
    limit: number;
    last4: string;
};

type Category = 'Alimentación' | 'Transporte' | 'Servicios' | 'Entretenimiento' | 'Compras' | 'Salud' | 'Otros';

type Transaction = {
    id: string;
    cardId: string;
    amount: number;
    description: string;
    category: Category;
    date: string;
    status: 'pending' | 'paid';
};

type PaymentRecord = {
    id: string;
    cardId: string;
    amount: number;
    date: string;
    transactionCount: number;
};

// --- Datos Iniciales de Ejemplo ---
const INITIAL_CARDS: Card[] = [
    { id: '1', name: 'Visa Platinum', bank: 'Banco Edwards', color: 'from-blue-600 to-blue-800', limit: 5800000, last4: '4557' },
    { id: '2', name: 'Mastercard Black', bank: 'Banco B', color: 'from-gray-700 to-black', limit: 8000, last4: '8890' },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
    { id: 't1', cardId: '1', amount: 45500, description: 'Supermercado Lider', category: 'Alimentación', date: '2025-12-01', status: 'pending' },
];

// --- Configuración API Gemini ---
const apiKey = ""; // La clave se inyecta en tiempo de ejecución

// --- Utilidades PDF ---
declare global {
    interface Window {
        pdfjsLib: any;
    }
}

const loadPdfLib = async () => {
    if (window.pdfjsLib) return;

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    document.body.appendChild(script);

    return new Promise<void>((resolve, reject) => {
        script.onload = () => {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            resolve();
        };
        script.onerror = reject;
    });
};

// --- Componente Principal ---
export default function Page() {
    // Estados
    const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'history' | 'cards'>('dashboard');
    const [cards, setCards] = useState<Card[]>(INITIAL_CARDS);
    const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
    const [payments, setPayments] = useState<PaymentRecord[]>([]);

    // Estados AI y Upload
    const [aiAdvice, setAiAdvice] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [importText, setImportText] = useState('');
    const [isImporting, setIsImporting] = useState(false);
    const [importStatus, setImportStatus] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Form States
    const [newTx, setNewTx] = useState({ amount: '', description: '', category: 'Otros', cardId: '', date: new Date().toISOString().split('T')[0] });
    const [newCard, setNewCard] = useState({ name: '', bank: '', limit: '', last4: '' });
    const [editingCardId, setEditingCardId] = useState<string | null>(null);

    // --- Lógica de Negocio ---

    const getCardDebt = (cardId: string) => {
        return transactions
            .filter(t => t.cardId === cardId && t.status === 'pending')
            .reduce((sum, t) => sum + t.amount, 0);
    };

    const getCategoryAnalysis = () => {
        const analysis: Record<string, number> = {};
        let total = 0;

        transactions.filter(t => t.status === 'pending').forEach(t => {
            analysis[t.category] = (analysis[t.category] || 0) + t.amount;
            total += t.amount;
        });

        return Object.entries(analysis)
            .sort(([, a], [, b]) => b - a)
            .map(([cat, amount]) => ({
                category: cat,
                amount,
                percentage: total > 0 ? (amount / total) * 100 : 0
            }));
    };

    const getMonthlyStats = () => {
        const stats: Record<string, {
            total: number,
            byCard: Record<string, number>,
            byCategory: Record<string, number>
        }> = {};

        transactions.forEach(t => {
            const dateObj = new Date(t.date);
            if (isNaN(dateObj.getTime())) return;

            // Clave formato YYYY-MM para ordenar correctamente
            const monthKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;

            if (!stats[monthKey]) {
                stats[monthKey] = { total: 0, byCard: {}, byCategory: {} };
            }

            stats[monthKey].total += t.amount;

            // Agrupar por tarjeta
            stats[monthKey].byCard[t.cardId] = (stats[monthKey].byCard[t.cardId] || 0) + t.amount;

            // Agrupar por categoría
            stats[monthKey].byCategory[t.category] = (stats[monthKey].byCategory[t.category] || 0) + t.amount;
        });

        // Convertir a array y ordenar descendente (mes más reciente primero)
        return Object.entries(stats)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([key, data]) => {
                const [year, month] = key.split('-');
                const date = new Date(parseInt(year), parseInt(month) - 1);
                const monthLabel = date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
                return {
                    key,
                    label: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
                    ...data
                };
            });
    };

    const handlePayCard = (cardId: string) => {
        const debt = getCardDebt(cardId);
        if (debt <= 0) return;

        const pendingTx = transactions.filter(t => t.cardId === cardId && t.status === 'pending');

        const newPayment: PaymentRecord = {
            id: Date.now().toString(),
            cardId,
            amount: debt,
            date: new Date().toISOString().split('T')[0],
            transactionCount: pendingTx.length
        };

        setPayments([newPayment, ...payments]);
        setTransactions(prev => prev.map(t =>
            (t.cardId === cardId && t.status === 'pending') ? { ...t, status: 'paid' } : t
        ));

        alert(`Pago registrado exitosamente por $${debt.toLocaleString('es-CL')}`);
    };

    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTx.amount || !newTx.cardId) return;

        const tx: Transaction = {
            id: Date.now().toString(),
            cardId: newTx.cardId,
            amount: parseFloat(newTx.amount),
            description: newTx.description || 'Sin descripción',
            category: newTx.category as Category,
            date: newTx.date,
            status: 'pending'
        };

        setTransactions([tx, ...transactions]);
        setNewTx({ ...newTx, amount: '', description: '' });
    };

    const handleSaveCard = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCard.name) return;

        if (editingCardId) {
            setCards(cards.map(c => c.id === editingCardId ? {
                ...c,
                name: newCard.name,
                bank: newCard.bank || 'Banco Genérico',
                limit: parseFloat(newCard.limit) || 0,
                last4: newCard.last4 || '0000'
            } : c));
            setEditingCardId(null);
        } else {
            const colors = [
                'from-emerald-600 to-emerald-800',
                'from-purple-600 to-purple-800',
                'from-rose-600 to-rose-800',
                'from-amber-500 to-orange-700'
            ];
            const randomColor = colors[Math.floor(Math.random() * colors.length)];

            const card: Card = {
                id: Date.now().toString(),
                name: newCard.name,
                bank: newCard.bank || 'Banco Genérico',
                color: randomColor,
                limit: parseFloat(newCard.limit) || 0,
                last4: newCard.last4 || '0000'
            };

            setCards([...cards, card]);
        }

        setNewCard({ name: '', bank: '', limit: '', last4: '' });
    };

    const handleEditCard = (card: Card) => {
        setNewCard({ name: card.name, bank: card.bank, limit: card.limit.toString(), last4: card.last4 });
        setEditingCardId(card.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeleteCard = (id: string) => {
        const hasPending = transactions.some(t => t.cardId === id);
        const hasHistory = payments.some(p => p.cardId === id);

        if (hasPending || hasHistory) {
            alert("⚠️ No se puede eliminar esta tarjeta porque tiene movimientos o historial de pagos asociados. Elimina los movimientos primero si realmente deseas borrarla.");
            return;
        }

        if (window.confirm("¿Estás seguro de que deseas eliminar esta tarjeta?")) {
            setCards(cards.filter(c => c.id !== id));
            if (editingCardId === id) {
                handleCancelEdit();
            }
        }
    };

    const handleCancelEdit = () => {
        setEditingCardId(null);
        setNewCard({ name: '', bank: '', limit: '', last4: '' });
    };

    // --- Integración Gemini AI & PDF Parsing ---

    const callGemini = async (prompt: string, isJson: boolean = false) => {
        try {
            const payload: any = {
                contents: [{ parts: [{ text: prompt }] }]
            };

            if (isJson) {
                payload.generationConfig = { responseMimeType: "application/json" };
            }

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text;
        } catch (error) {
            console.error("Error calling Gemini:", error);
            return null;
        }
    };

    const extractTextFromPdf = async (file: File): Promise<string> => {
        await loadPdfLib();
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument(arrayBuffer).promise;

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            fullText += `--- PÁGINA ${i} ---\n${pageText}\n`;
        }
        return fullText;
    };

    const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsImporting(true);
        setImportStatus('Leyendo archivo PDF...');

        try {
            const pdfText = await extractTextFromPdf(file);
            setImportStatus('Analizando movimientos con IA...');

            const prompt = `Actúa como un analista de datos bancarios. He extraído el texto crudo de un estado de cuenta (PDF) chileno.
      
      Texto del PDF:
      "${pdfText.substring(0, 30000)}" 
      
      Instrucciones:
      1. Identifica las transacciones de COMPRA o GASTO (ignora pagos a la tarjeta, abonos, saldo inicial).
      2. Ignora filas que parezcan totales o encabezados confusos.
      3. Extrae: 
         - "description" (Nombre del comercio, ej: UBER, NETFLIX, JUMBO). Limpia el texto de códigos raros.
         - "amount" (Monto numérico. El formato chileno usa "." como separador de miles. EJEMPLO: "5.800" es 5800. "$ 34.000" es 34000).
         - "date" (Fecha en formato YYYY-MM-DD. Asume el año actual o el que aparezca en el documento. Si dice 22/12, es 2025-12-22 según contexto).
         - "category" (Clasifica INTELIGENTEMENTE en: 'Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Compras', 'Salud', 'Otros').
      
      Devuelve SOLAMENTE un JSON array válido con los objetos.`;

            const result = await callGemini(prompt, true);

            if (result) {
                const parsed = JSON.parse(result);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const newTxs: Transaction[] = parsed.map((t: any) => ({
                        id: Date.now().toString() + Math.random().toString().slice(2, 6),
                        cardId: cards[0]?.id || '1',
                        amount: t.amount,
                        description: t.description,
                        category: t.category,
                        date: t.date,
                        status: 'pending'
                    }));

                    setTransactions(prev => [...newTxs, ...prev]);
                    alert(`✅ ¡Procesado! Se encontraron ${newTxs.length} transacciones en el PDF.`);
                    setShowImportModal(false);
                } else {
                    alert("⚠️ No encontré transacciones claras. El PDF podría ser una imagen escaneada (no soportada) o tener un formato inusual.");
                }
            }

        } catch (error) {
            console.error(error);
            alert("❌ Error al procesar el PDF. Asegúrate de que sea un PDF de texto (no imagen escaneada).");
        } finally {
            setIsImporting(false);
            setImportStatus('');
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSmartImportText = async () => {
        if (!importText.trim()) return;
        setIsImporting(true);
        setImportStatus('Procesando texto...');

        const prompt = `Eres un asistente que extrae datos estructurados. Analiza: "${importText}"
    Devuelve un JSON array con objetos {description, amount (number), date (YYYY-MM-DD), category}. 
    Categorías validas: 'Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Compras', 'Salud', 'Otros'.`;

        const result = await callGemini(prompt, true);

        if (result) {
            try {
                const parsed = JSON.parse(result);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const newTxs: Transaction[] = parsed.map((t: any) => ({
                        id: Date.now().toString() + Math.random().toString().slice(2, 6),
                        cardId: cards[0]?.id || '1',
                        amount: t.amount,
                        description: t.description || 'Gasto importado',
                        category: t.category,
                        date: t.date,
                        status: 'pending'
                    }));
                    setTransactions(prev => [...newTxs, ...prev]);
                    setImportText('');
                    setShowImportModal(false);
                    alert(`✨ ¡Éxito! ${newTxs.length} movimientos importados.`);
                }
            } catch (e) { console.error(e); }
        }
        setIsImporting(false);
        setImportStatus('');
    };

    const analyzeFinances = async () => {
        setIsAnalyzing(true);
        const summaryData = {
            totalPending: transactions.filter(t => t.status === 'pending').reduce((acc, t) => acc + t.amount, 0),
            topCategories: getCategoryAnalysis().slice(0, 3),
            cardsStatus: cards.map(c => ({
                name: c.name,
                limit: c.limit,
                currentDebt: getCardDebt(c.id),
                utilization: (getCardDebt(c.id) / c.limit * 100).toFixed(1) + '%'
            }))
        };

        const prompt = `Analiza este estado financiero JSON: ${JSON.stringify(summaryData)}.
    Dame 3 consejos breves y un diagnóstico en español. Sé motivador.`;

        const result = await callGemini(prompt);
        setAiAdvice(result || "Error al conectar con el asesor.");
        setIsAnalyzing(false);
    };

    // --- Renderizado ---

    const renderDashboard = () => (
        <div className="space-y-6">
            {/* Botón de Asesor IA */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-1 shadow-lg">
                <div className="bg-white rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-purple-600 fill-purple-100" />
                                Asistente Financiero Gemini
                            </h2>
                            <p className="text-slate-500 text-sm mt-1">
                                Obtén un análisis instantáneo de tus deudas y consejos de ahorro personalizados.
                            </p>
                        </div>
                        <button
                            onClick={analyzeFinances}
                            disabled={isAnalyzing}
                            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                            {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                            {isAnalyzing ? "Analizando..." : "Analizar mis Finanzas"}
                        </button>
                    </div>

                    {aiAdvice && (
                        <div className="animate-in fade-in slide-in-from-top-2 duration-500 bg-slate-50 border border-slate-100 rounded-xl p-5 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                            <div className="flex gap-2 mb-2 font-semibold text-purple-700">
                                <Lightbulb className="w-4 h-4" />
                                <span>Consejo Inteligente:</span>
                            </div>
                            {aiAdvice}
                        </div>
                    )}
                </div>
            </div>

            {/* Resumen Superior */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                        <DollarSign className="w-5 h-5" />
                        <h3 className="font-medium">Deuda Total Pendiente</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-800">
                        ${transactions.filter(t => t.status === 'pending').reduce((acc, t) => acc + t.amount, 0).toLocaleString('es-CL')}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                        <TrendingUp className="w-5 h-5" />
                        <h3 className="font-medium">Gastos este Mes</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-800">{transactions.filter(t => t.status === 'pending').length} movimientos</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                        <CreditCard className="w-5 h-5" />
                        <h3 className="font-medium">Tarjetas Activas</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-800">{cards.length}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tabla de Pagos Pendientes */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                            <CreditCard className="w-4 h-4" /> Resumen de Pagos por Tarjeta
                        </h2>
                    </div>
                    <div className="p-5">
                        {cards.map(card => {
                            const debt = getCardDebt(card.id);
                            return (
                                <div key={card.id} className="flex flex-col sm:flex-row justify-between items-center py-4 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors rounded-lg px-2">
                                    <div className="flex items-center gap-3 w-full sm:w-auto mb-2 sm:mb-0">
                                        <div className={`w-10 h-6 rounded bg-gradient-to-r ${card.color} shadow-sm`}></div>
                                        <div>
                                            <p className="font-medium text-slate-800">{card.name}</p>
                                            <p className="text-xs text-slate-500">{card.bank} **** {card.last4}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                                        <div className="text-right">
                                            <p className="text-sm text-slate-500">A pagar</p>
                                            <p className="font-bold text-lg text-slate-800">${debt.toLocaleString('es-CL')}</p>
                                        </div>
                                        <button
                                            onClick={() => handlePayCard(card.id)}
                                            disabled={debt === 0}
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${debt > 0
                                                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200'
                                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                                }`}
                                        >
                                            {debt > 0 ? 'Pagar Ahora' : 'Al día'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Análisis de Gastos Global (Pendientes) */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="p-5 border-b border-slate-100 bg-slate-50">
                        <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                            <PieChart className="w-4 h-4" /> Distribución de Gastos (Pendientes)
                        </h2>
                    </div>
                    <div className="p-5 space-y-4">
                        {getCategoryAnalysis().length === 0 ? (
                            <p className="text-center text-slate-400 py-8">No hay gastos pendientes para analizar.</p>
                        ) : (
                            getCategoryAnalysis().map((cat, idx) => (
                                <div key={idx} className="space-y-1">
                                    <div className="flex justify-between text-sm">
                                        <span className="font-medium text-slate-700">{cat.category}</span>
                                        <span className="text-slate-500">${cat.amount.toLocaleString('es-CL')} ({cat.percentage.toFixed(0)}%)</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-indigo-500 rounded-full"
                                            style={{ width: `${cat.percentage}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Nueva Sección: Análisis Mensual */}
            <div className="mt-8 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-blue-600" /> Comparativa Mensual de Gastos
                    </h2>
                    <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                        Incluye pagados y pendientes
                    </span>
                </div>
                <div className="p-6">
                    {getMonthlyStats().length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                            No hay suficientes datos históricos para generar comparativas mensuales.
                        </div>
                    ) : (
                        <div className="space-y-8">
                            {getMonthlyStats().map((stat, idx) => (
                                <div key={stat.key} className="border border-slate-100 rounded-xl p-4 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                                            <span className="w-2 h-8 bg-blue-500 rounded-full"></span>
                                            {stat.label}
                                        </h3>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 uppercase font-semibold">Total Gastado</p>
                                            <p className="text-xl font-bold text-slate-900">${stat.total.toLocaleString('es-CL')}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        {/* Desglose por Tarjeta */}
                                        <div>
                                            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-3 flex items-center gap-1">
                                                <CreditCard className="w-3 h-3" /> Por Tarjeta
                                            </h4>
                                            <div className="space-y-3">
                                                {Object.entries(stat.byCard).map(([cardId, amount]) => {
                                                    const card = cards.find(c => c.id === cardId);
                                                    const percentage = (amount / stat.total) * 100;
                                                    return (
                                                        <div key={cardId} className="relative">
                                                            <div className="flex justify-between text-sm mb-1">
                                                                <span className="font-medium text-slate-700">{card?.name || 'Tarjeta Desconocida'}</span>
                                                                <span className="text-slate-600">${amount.toLocaleString('es-CL')}</span>
                                                            </div>
                                                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full bg-gradient-to-r ${card?.color || 'from-gray-400 to-gray-600'}`}
                                                                    style={{ width: `${percentage}%` }}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Desglose por Categoría */}
                                        <div>
                                            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-3 flex items-center gap-1">
                                                <BarChart3 className="w-3 h-3" /> Top Categorías
                                            </h4>
                                            <div className="space-y-2">
                                                {Object.entries(stat.byCategory)
                                                    .sort(([, a], [, b]) => b - a)
                                                    .slice(0, 4) // Solo top 4 para no saturar
                                                    .map(([cat, amount]) => {
                                                        const percentage = (amount / stat.total) * 100;
                                                        return (
                                                            <div key={cat} className="flex items-center gap-3 text-sm">
                                                                <div className="w-24 font-medium text-slate-600 truncate">{cat}</div>
                                                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div className="h-full bg-indigo-400" style={{ width: `${percentage}%` }}></div>
                                                                </div>
                                                                <div className="w-20 text-right text-slate-500">${amount.toLocaleString('es-CL')}</div>
                                                            </div>
                                                        );
                                                    })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderTransactions = () => (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">

            {/* Modal de Importación */}
            {showImportModal && (
                <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-purple-50 to-indigo-50">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-purple-600" /> Importador Inteligente
                            </h3>
                            <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Opción 1: Subir PDF */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-red-500" />
                                    Opción A: Subir Estado de Cuenta (PDF)
                                </label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${isImporting ? 'bg-slate-50 border-slate-300' : 'border-purple-200 hover:bg-purple-50 hover:border-purple-300'}`}
                                >
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        accept=".pdf"
                                        className="hidden"
                                        onChange={handlePdfUpload}
                                        disabled={isImporting}
                                    />
                                    {isImporting ? (
                                        <div className="flex flex-col items-center gap-2">
                                            <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
                                            <p className="text-sm text-purple-700 font-medium">{importStatus}</p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-2">
                                            <Upload className="w-8 h-8 text-purple-400" />
                                            <p className="text-sm text-slate-600">Haz click para subir tu archivo PDF</p>
                                            <p className="text-xs text-slate-400">Banco Edwards, Santander, Chile, etc.</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-slate-200"></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-white px-2 text-slate-400">O también</span>
                                </div>
                            </div>

                            {/* Opción 2: Pegar Texto */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                    <Brain className="w-4 h-4 text-blue-500" />
                                    Opción B: Pegar Texto Libre
                                </label>
                                <textarea
                                    className="w-full h-24 p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-mono resize-none"
                                    placeholder="Ej: Ayer gasté 15.000 en Uber y 40.000 en el super."
                                    value={importText}
                                    onChange={(e) => setImportText(e.target.value)}
                                    disabled={isImporting}
                                />
                                <button
                                    onClick={handleSmartImportText}
                                    disabled={isImporting || !importText.trim()}
                                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-lg disabled:opacity-50"
                                >
                                    Procesar Texto
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Formulario de Ingreso Manual */}
            <div className="lg:col-span-1">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 sticky top-4">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <Plus className="w-5 h-5 text-blue-600" /> Nuevo Gasto
                        </h2>
                        <button
                            onClick={() => setShowImportModal(true)}
                            className="text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full font-bold hover:bg-purple-200 transition-colors flex items-center gap-1 shadow-sm border border-purple-200"
                        >
                            <Sparkles className="w-3 h-3" /> Importar PDF / Texto
                        </button>
                    </div>

                    <form onSubmit={handleAddTransaction} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Tarjeta</label>
                            <select
                                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newTx.cardId}
                                onChange={(e) => setNewTx({ ...newTx, cardId: e.target.value })}
                                required
                            >
                                <option value="">Selecciona una tarjeta</option>
                                {cards.map(c => <option key={c.id} value={c.id}>{c.name} ({c.last4}) - {c.bank}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Monto</label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-slate-400">$</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    className="w-full pl-8 p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    placeholder="0"
                                    value={newTx.amount}
                                    onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                            <input
                                type="text"
                                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="Ej: Netflix, Comida..."
                                value={newTx.description}
                                onChange={(e) => setNewTx({ ...newTx, description: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                            <select
                                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newTx.category}
                                onChange={(e) => setNewTx({ ...newTx, category: e.target.value })}
                            >
                                {['Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Compras', 'Salud', 'Otros'].map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex justify-center items-center gap-2">
                            <Save className="w-4 h-4" /> Guardar Gasto
                        </button>
                    </form>
                </div>
            </div>

            {/* Lista de Movimientos */}
            <div className="lg:col-span-2 space-y-4">
                <h2 className="text-lg font-bold text-slate-800 mb-4">Últimos Movimientos (Pendientes)</h2>
                {transactions.filter(t => t.status === 'pending').length === 0 ? (
                    <div className="bg-white p-12 rounded-xl text-center border border-dashed border-slate-300">
                        <p className="text-slate-400">No tienes gastos pendientes por pagar.</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 uppercase font-medium">
                                <tr>
                                    <th className="px-6 py-3">Fecha</th>
                                    <th className="px-6 py-3">Desc.</th>
                                    <th className="px-6 py-3">Tarjeta</th>
                                    <th className="px-6 py-3">Monto</th>
                                    <th className="px-6 py-3"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {transactions.filter(t => t.status === 'pending').map(t => {
                                    const card = cards.find(c => c.id === t.cardId);
                                    return (
                                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-slate-500">{t.date}</td>
                                            <td className="px-6 py-4 font-medium text-slate-800">
                                                {t.description}
                                                <span className="block text-xs text-slate-400 font-normal">{t.category}</span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{card?.name} ({card?.last4})</td>
                                            <td className="px-6 py-4 font-bold text-slate-800">${t.amount.toLocaleString('es-CL')}</td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => setTransactions(transactions.filter(x => x.id !== t.id))}
                                                    className="text-red-400 hover:text-red-600 p-1"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );

    const renderHistory = () => (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <History className="w-5 h-5 text-indigo-600" /> Historial de Pagos Realizados
                </h2>
                <p className="text-slate-500 text-sm mt-1">Aquí se guardan los cierres de tarjeta que has pagado.</p>
            </div>

            {payments.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                    Aún no has registrado ningún pago de tarjeta.
                </div>
            ) : (
                <div className="divide-y divide-slate-100">
                    {payments.map(p => {
                        const card = cards.find(c => c.id === p.cardId);
                        return (
                            <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50">
                                <div className="flex items-center gap-4">
                                    <div className="bg-green-100 p-2 rounded-full text-green-600">
                                        <CheckCircle className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-800">Pago de {card?.name} ({card?.last4})</p>
                                        <p className="text-sm text-slate-500">Fecha: {p.date} • {p.transactionCount} gastos incluidos</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xl font-bold text-slate-800">${p.amount.toLocaleString('es-CL')}</p>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                        Pagado
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );

    const renderCardsManager = () => (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className={`bg-white p-6 rounded-xl shadow-sm border ${editingCardId ? 'border-indigo-200 ring-4 ring-indigo-50' : 'border-slate-100'} transition-all`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-bold text-slate-800">
                        {editingCardId ? '✏️ Editar Tarjeta' : 'Agregar Nueva Tarjeta'}
                    </h2>
                    {editingCardId && (
                        <button onClick={handleCancelEdit} className="text-xs text-slate-500 hover:text-slate-700 underline">
                            Cancelar edición
                        </button>
                    )}
                </div>

                <form onSubmit={handleSaveCard} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">Nombre (Alias)</label>
                        <input
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Ej: Visa Gold"
                            value={newCard.name}
                            onChange={e => setNewCard({ ...newCard, name: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">Banco Emisor</label>
                        <input
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Ej: Banco Edwards"
                            value={newCard.bank}
                            onChange={e => setNewCard({ ...newCard, bank: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">Límite de Crédito</label>
                        <input
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            type="number"
                            placeholder="0"
                            value={newCard.limit}
                            onChange={e => setNewCard({ ...newCard, limit: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">Últimos 4 dígitos</label>
                        <input
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            maxLength={4}
                            placeholder="Ej: 4557"
                            value={newCard.last4}
                            onChange={e => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                                setNewCard({ ...newCard, last4: val });
                            }}
                        />
                    </div>
                    <div className="md:col-span-2 flex gap-2">
                        {editingCardId && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="flex-1 bg-slate-100 text-slate-600 rounded-lg py-2 font-medium hover:bg-slate-200"
                            >
                                Cancelar
                            </button>
                        )}
                        <button type="submit" className={`flex-1 text-white rounded-lg py-2 font-medium shadow-md transition-all ${editingCardId ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-800 hover:bg-slate-900'}`}>
                            {editingCardId ? 'Actualizar Información' : 'Guardar Nueva Tarjeta'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {cards.map(card => (
                    <div key={card.id} className={`p-6 rounded-xl text-white bg-gradient-to-r ${card.color} shadow-lg relative overflow-hidden group`}>
                        <div className="relative z-10 flex justify-between items-start">
                            <div>
                                <p className="text-sm opacity-80 mb-1">{card.bank}</p>
                                <h3 className="text-2xl font-bold tracking-wide">{card.name}</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleEditCard(card)}
                                    className="p-2 bg-white/10 rounded-full hover:bg-white/20 backdrop-blur-sm transition-colors"
                                    title="Editar Tarjeta"
                                >
                                    <Edit className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDeleteCard(card.id)}
                                    className="p-2 bg-white/10 rounded-full hover:bg-red-500/50 backdrop-blur-sm transition-colors text-white/80 hover:text-white"
                                    title="Eliminar Tarjeta"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div className="relative z-10 mt-8 flex justify-between items-end">
                            <div>
                                <p className="text-xs opacity-70">Límite</p>
                                <p className="font-mono">${card.limit.toLocaleString('es-CL')}</p>
                            </div>
                            <p className="font-mono text-sm opacity-90">**** **** **** {card.last4}</p>
                        </div>
                        {/* Decoración de fondo */}
                        <div className="absolute -right-6 -bottom-10 w-32 h-32 bg-white opacity-10 rounded-full blur-xl"></div>
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <CreditCard className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                            Control de Tarjetas
                        </h1>
                    </div>
                    <div className="text-sm text-slate-500 hidden sm:block">
                        {new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {/* Navegación Tabs */}
                <div className="flex overflow-x-auto space-x-1 bg-slate-200/50 p-1 rounded-xl mb-8 w-full md:w-auto md:inline-flex">
                    {[
                        { id: 'dashboard', label: 'Resumen', icon: PieChart },
                        { id: 'transactions', label: 'Movimientos', icon: DollarSign },
                        { id: 'history', label: 'Historial Pagos', icon: History },
                        { id: 'cards', label: 'Mis Tarjetas', icon: CreditCard },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                                }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Vistas Dinámicas */}
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {activeTab === 'dashboard' && renderDashboard()}
                    {activeTab === 'transactions' && renderTransactions()}
                    {activeTab === 'history' && renderHistory()}
                    {activeTab === 'cards' && renderCardsManager()}
                </div>

            </main>
        </div>
    );
}