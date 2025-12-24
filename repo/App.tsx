



import React, { useState, useMemo, useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { AccessibilityProvider, useAccessibility } from './contexts/AccessibilityContext';
import PublicForm from './components/PublicForm';
import CalculatorModal from './components/CalculatorModal';
import SettingsModal from './components/SettingsModal';
import OrderFormModal from './components/OrderFormModal';
import OrdersDashboard from './components/OrdersDashboard';
import Header from './components/Header';
import useUserLocalStorage from './hooks/useUserLocalStorage';
import type { Order } from './types';
import { OrderStatus } from './types';
import { hexToRgb } from './utils/colorUtils';
import { sendStatusUpdateNotification, sendExpirationNotification } from './services/telegramService';

interface ManualOrderInput {
    customerName: string;
    customerPhone?: string;
    product: string;
    price: number;
    status: OrderStatus;
}

const MainApp: React.FC = () => {
    const [activeView, setActiveView] = useState<'dashboard' | 'form'>('dashboard');
    const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
    const [orders, setOrders] = useUserLocalStorage<Order[]>('orders-log', []);
    const { settings } = useSettings();
    const { speak, isScreenReaderEnabled, toggleScreenReader, isColorInverted, toggleColorInvert } = useAccessibility();
    
    // Effect to check for expired orders periodically
    useEffect(() => {
        const checkExpirations = async () => {
            if (!settings.telegramToken || !settings.telegramChatId) return;

            const now = new Date();
            const expiredOrders = orders.filter(order => 
                !order.isDeleted &&
                order.status !== OrderStatus.Cancelled &&
                order.expirationDate &&
                !order.isExpirationNotified &&
                new Date(order.expirationDate) <= now
            );

            if (expiredOrders.length > 0) {
                // Update local state first to prevent double sending while async operations finish
                const updatedOrders = orders.map(order => {
                    if (expiredOrders.some(eo => eo.id === order.id)) {
                        return { ...order, isExpirationNotified: true };
                    }
                    return order;
                });
                setOrders(updatedOrders);

                // Send notifications
                for (const order of expiredOrders) {
                    try {
                        await sendExpirationNotification(settings.telegramToken, settings.telegramChatId, order);
                        console.log(`Expiration notification sent for order #${order.id}`);
                    } catch (error) {
                        console.error(`Failed to send expiration notification for order #${order.id}:`, error);
                    }
                }
            }
        };

        // Check immediately on load and then every 60 seconds
        checkExpirations();
        const timer = setInterval(checkExpirations, 60000);

        return () => clearInterval(timer);
    }, [orders, settings, setOrders]);


    const handleAddOrder = (newOrderData: Omit<Order, 'id' | 'date' | 'status'>) => {
        const newOrder: Order = {
            ...newOrderData,
            id: Date.now(),
            date: new Date().toISOString(),
            status: OrderStatus.Pending,
            isExpirationNotified: false, // Initialize flag
        };
        setOrders(prevOrders => [newOrder, ...prevOrders]);
    };

    const handleAddManualOrder = (manualOrder: ManualOrderInput) => {
        const newOrder: Order = {
            id: Date.now(),
            date: new Date().toISOString(),
            status: manualOrder.status,
            customerName: manualOrder.customerName,
            customerPhone: manualOrder.customerPhone,
            customerUsername: '',
            product: manualOrder.product,
            price: manualOrder.price,
            salesPlatform: 'إضافة يدوية',
            productDuration: 'غير محدد',
            productWarranty: 'بدون ضمان',
            paymentMethod: 'غير محدد',
            province: 'غير محدد',
            region: '',
            isExpirationNotified: false,
        };
        setOrders(prevOrders => [newOrder, ...prevOrders]);
        setIsManualOrderOpen(false);
        speak('تمت إضافة الطلب يدوياً');
    };

    const handleDeleteOrder = (id: number) => {
        setOrders(prevOrders =>
            prevOrders.map(order =>
                order.id === id ? { ...order, isDeleted: true } : order
            )
        );
    };
    
    const handlePermanentDeleteOrder = (id: number) => {
        setOrders(prevOrders => prevOrders.filter(order => order.id !== id));
    };

    const handleRestoreOrder = (id: number) => {
        setOrders(prevOrders =>
            prevOrders.map(order =>
                order.id === id ? { ...order, isDeleted: false } : order
            )
        );
    };

    const handleUpdateOrderStatus = (id: number, status: OrderStatus) => {
        const orderToUpdate = orders.find(order => order.id === id);

        setOrders(prevOrders => 
            prevOrders.map(order => 
                order.id === id ? { ...order, status } : order
            )
        );

        if (!orderToUpdate) return;

        const problemStatuses: OrderStatus[] = [
            OrderStatus.Cancelled,
            OrderStatus.Replacement,
            OrderStatus.NotReceived,
            OrderStatus.ProductIssue,
            OrderStatus.Damaged
        ];

        if (problemStatuses.includes(status)) {
            if (settings.telegramToken && settings.telegramChatId) {
                sendStatusUpdateNotification(settings.telegramToken, settings.telegramChatId, orderToUpdate, status)
                    .catch(error => {
                        console.error("Failed to send status update notification:", error);
                    });
            }
        }
    };

    return (
        <>
            <Header onSettingsClick={() => setIsSettingsOpen(true)} />
            <div className="container mx-auto px-4 md:px-6 py-6 space-y-6">
                <div className="glass p-4 rounded-2xl shadow-lg space-y-4">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setIsManualOrderOpen(true)}
                                className="px-4 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 transition"
                            >
                                + إضافة طلب يدوي
                            </button>
                            <button
                                type="button"
                                onClick={() => { setIsCalculatorOpen(true); speak('تم فتح الآلة الحاسبة'); }}
                                className="px-4 py-2.5 rounded-xl bg-white/20 dark:bg-black/20 text-gray-800 dark:text-gray-200 font-semibold hover:bg-white/30 dark:hover:bg-black/30 transition"
                            >
                                🧮 الآلة الحاسبة
                            </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                            <button
                                type="button"
                                onClick={toggleScreenReader}
                                className="px-3 py-2 rounded-xl bg-white/20 dark:bg-black/20 text-gray-700 dark:text-gray-200 hover:bg-white/30 dark:hover:bg-black/30 transition"
                            >
                                🔊 نظام المكفوفين {isScreenReaderEnabled ? '✅' : ''}
                            </button>
                            <button
                                type="button"
                                onClick={toggleColorInvert}
                                className="px-3 py-2 rounded-xl bg-white/20 dark:bg-black/20 text-gray-700 dark:text-gray-200 hover:bg-white/30 dark:hover:bg-black/30 transition"
                            >
                                👁️ عمى الألوان {isColorInverted ? '✅' : ''}
                            </button>
                        </div>
                    </div>
                    <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 max-w-xs">
                        <button
                            onClick={() => setActiveView('dashboard')}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeView === 'dashboard' ? 'bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20'}`}
                        >
                            لوحة التحكم
                        </button>
                        <button
                            onClick={() => setActiveView('form')}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeView === 'form' ? 'bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20'}`}
                        >
                            نموذج طلب جديد
                        </button>
                    </div>
                </div>

                {activeView === 'dashboard' ? (
                    <OrdersDashboard
                        orders={orders}
                        onDelete={handleDeleteOrder}
                        onPermanentDelete={handlePermanentDeleteOrder}
                        onRestore={handleRestoreOrder}
                        onUpdateStatus={handleUpdateOrderStatus}
                    />
                ) : (
                    <div className="flex justify-center">
                        <PublicForm onOrderAdded={handleAddOrder} />
                    </div>
                )}
            </div>

            {isCalculatorOpen && <CalculatorModal onClose={() => { setIsCalculatorOpen(false); speak('تم إغلاق الآلة الحاسبة'); }} />}
            {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
            {isManualOrderOpen && (
                <OrderFormModal
                    onClose={() => setIsManualOrderOpen(false)}
                    onSave={handleAddManualOrder}
                />
            )}
        </>
    );
}

const AppContent: React.FC = () => {
    const { settings } = useSettings();

    const primaryRgb = useMemo(() => hexToRgb(settings.primaryColor), [settings.primaryColor]);

    const backgroundStyle = useMemo(() => {
        if (!primaryRgb) return {};
        const color = `rgb(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b})`;
        
        // Strong Black and Red (Primary) Gradient
        return {
            background: `linear-gradient(135deg, #0a0a0a, #1a0000, ${color} 80%, #000000)`,
            backgroundSize: '400% 400%',
            animation: 'gradient-animation 8s ease infinite',
        };
    }, [primaryRgb, settings.theme]);

    const renderBackground = () => {
        if (settings.backgroundType === 'image' && settings.backgroundMediaUrl) {
            return (
                <>
                    <img 
                        src={settings.backgroundMediaUrl} 
                        alt="Background" 
                        className="absolute inset-0 w-full h-full object-cover animate-scale-in" 
                    />
                    {/* Semi-transparent overlay for readability */}
                    <div className="absolute inset-0 bg-slate-50/60 dark:bg-slate-950/60 backdrop-blur-[2px]"></div>
                </>
            );
        }
        if (settings.backgroundType === 'video' && settings.backgroundMediaUrl) {
             return (
                <>
                    <video 
                        src={settings.backgroundMediaUrl} 
                        autoPlay 
                        loop 
                        muted 
                        playsInline 
                        className="absolute inset-0 w-full h-full object-cover animate-scale-in" 
                    />
                     {/* Semi-transparent overlay for readability */}
                     <div className="absolute inset-0 bg-slate-50/60 dark:bg-slate-950/60 backdrop-blur-[2px]"></div>
                </>
            );
        }
        
        // Default Gradient with Glowing Blobs
        return (
            <>
                <div className="absolute inset-0 transition-all duration-500" style={backgroundStyle}></div>
                
                {/* Glowing Red Circles / Orbs */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    {/* Top Left Blob */}
                    <div className="absolute top-0 -left-4 w-72 h-72 bg-primary-500 rounded-full mix-blend-screen filter blur-[80px] opacity-40 animate-blob"></div>
                    
                    {/* Top Right Blob */}
                    <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-500 rounded-full mix-blend-screen filter blur-[80px] opacity-40 animate-blob animation-delay-2000"></div>
                    
                    {/* Bottom Center Blob */}
                    <div className="absolute -bottom-8 left-20 w-96 h-96 bg-red-600 rounded-full mix-blend-screen filter blur-[100px] opacity-40 animate-blob animation-delay-4000"></div>
                    
                    {/* Center Floating Light */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary-400 rounded-full mix-blend-screen filter blur-[90px] opacity-20 animate-pulse"></div>
                </div>
            </>
        );
    };
    
    return (
        <main className="min-h-screen font-sans antialiased relative transition-colors duration-300 z-0 overflow-hidden">
            <div className="fixed inset-0 -z-10 h-full w-full bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
                 {renderBackground()}
            </div>
            <MainApp />
        </main>
    );
};

const App: React.FC = () => (
    <AuthProvider>
        <SettingsProvider>
          <AccessibilityProvider>
            <AppContent />
          </AccessibilityProvider>
        </SettingsProvider>
    </AuthProvider>
);

export default App;
