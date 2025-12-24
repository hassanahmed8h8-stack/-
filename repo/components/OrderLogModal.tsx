
import React, { useState, useMemo } from 'react';
import type { Order } from '../types';
import { OrderStatus } from '../types';
import OrderList from './OrderList';
import { CloseIcon, DownloadIcon } from './icons';
import { useAccessibility } from '../contexts/AccessibilityContext';


interface OrderLogModalProps {
    orders: Order[];
    onDelete: (id: number) => void;
    onPermanentDelete: (id: number) => void;
    onRestore: (id: number) => void;
    onUpdateStatus: (id: number, status: OrderStatus) => void;
    onClose: () => void;
}

const ProfitsSummaryModal: React.FC<{orders: Order[], onClose: () => void}> = ({ orders, onClose }) => {
    const { speak } = useAccessibility();
    const summary = useMemo(() => {
        const completedOrders = orders.filter(o => o.status === OrderStatus.Completed && !o.isDeleted);
        const cancelledOrdersCount = orders.filter(o => o.status === OrderStatus.Cancelled && !o.isDeleted).length;

        const totalProductRevenue = completedOrders.reduce((sum, order) => sum + order.price, 0);
        const totalDeliveryRevenue = completedOrders.reduce((sum, order) => sum + (order.deliveryFee || 0), 0);
        const grandTotal = totalProductRevenue + totalDeliveryRevenue;

        return {
            completedOrdersCount: completedOrders.length,
            totalProductRevenue,
            totalDeliveryRevenue,
            grandTotal,
            cancelledOrdersCount,
        };
    }, [orders]);

    const handleClose = () => {
        speak('إغلاق');
        onClose();
    }

    const SummaryCard: React.FC<{title: string, value: string, icon: string}> = ({ title, value, icon }) => (
        <div className="bg-white/10 dark:bg-black/20 p-4 rounded-xl text-center">
            <div className="text-3xl mb-2">{icon}</div>
            <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">{title}</h4>
            <p className="text-xl font-bold text-gray-800 dark:text-white">{value}</p>
        </div>
    );
    
    return (
        <div className="fixed inset-0 bg-black/30 z-[60] flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="glass rounded-2xl shadow-2xl w-full max-w-lg transform transition-all">
                <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">ملخص الأرباح</h2>
                    <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition text-gray-800 dark:text-gray-200" aria-label="إغلاق">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-6 space-y-4">
                    <div className="p-4 rounded-xl bg-primary-500/10 text-center">
                        <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300">إجمالي الأرباح (الطلبات المكتملة)</h3>
                        <p className="text-4xl font-extrabold text-primary-600 dark:text-primary-400 mt-1">
                            {summary.grandTotal.toLocaleString()} <span className="text-lg font-medium">د.ع</span>
                        </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <SummaryCard title="أرباح المنتجات" value={`${summary.totalProductRevenue.toLocaleString()} د.ع`} icon="📦" />
                        <SummaryCard title="أجور التوصيل" value={`${summary.totalDeliveryRevenue.toLocaleString()} د.ع`} icon="🚚" />
                        <SummaryCard title="الطلبات المكتملة" value={summary.completedOrdersCount.toString()} icon="✅" />
                        <SummaryCard title="الطلبات الملغية" value={summary.cancelledOrdersCount.toString()} icon="❌" />
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 border-t border-black/10 dark:border-white/10">
                    <button type="button" onClick={handleClose} className="px-5 py-2.5 rounded-xl transition-colors font-semibold bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 text-gray-800 dark:text-gray-200">إغلاق</button>
                </div>
            </div>
        </div>
    );
};

const OrderLogModal: React.FC<OrderLogModalProps> = ({ orders, onDelete, onPermanentDelete, onRestore, onUpdateStatus, onClose }) => {
    const [isProfitsModalOpen, setIsProfitsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'active' | 'deleted'>('active');
    const { speak } = useAccessibility();

    const displayedOrders = useMemo(() => {
        if (activeTab === 'active') {
            return orders.filter(o => !o.isDeleted);
        }
        return orders.filter(o => o.isDeleted);
    }, [orders, activeTab]);

    const handleClose = () => {
        speak('تم إغلاق سجل الطلبات');
        onClose();
    };

    const handleOpenProfits = () => {
        setIsProfitsModalOpen(true);
        speak('تم فتح ملخص الأرباح');
    }

    const handleDownloadOrders = () => {
        speak('بدء تحميل الطلبات');
        
        const fileContent = orders.map(order => {
            const details = [
                `--- طلب رقم: ${order.id} ---`,
                `الحالة: ${order.isDeleted ? `محذوف (${order.status})` : order.status}`,
                `تاريخ الطلب: ${new Date(order.date).toLocaleString('ar-EG')}`,
                `اسم الزبون: ${order.customerName}`,
                `يوزر الزبون: ${order.customerUsername || 'لا يوجد'}`,
                `رقم الزبون: ${order.customerPhone || 'لا يوجد'}`,
                `اسم المنتج: ${order.product}`,
                `السعر: ${order.price.toLocaleString()} د.ع`,
                `المحافظة: ${order.province}`,
                `المنطقة: ${order.region || 'لا يوجد'}`,
                `سعر التوصيل: ${order.deliveryFee ? `${order.deliveryFee.toLocaleString()} د.ع` : 'لا يوجد'}`,
                `منصة البيع: ${order.salesPlatform}`,
                `مدة المنتج: ${order.productDuration}`,
                `ضمان المنتج: ${order.productWarranty}`,
                `طريقة الدفع: ${order.paymentMethod}`,
                `تاريخ الانتهاء: ${order.expirationDate || 'لا يوجد'}`,
                `--------------------------`
            ];
            return details.join('\n');
        }).join('\n\n');

        const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `orders_export_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const tabButtonBase = "flex-1 py-2 px-2 rounded-lg transition-all text-sm font-semibold duration-300";
    const activeTabStyle = "bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300";
    const inactiveTabStyle = "text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20";

    return (
        <>
            <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
                <div className="glass rounded-2xl shadow-2xl w-full max-w-4xl transform transition-all h-[90vh] flex flex-col">
                    <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10 flex-shrink-0">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white">سجل الطلبات</h2>
                        <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition" aria-label="إغلاق">
                            <span className="text-xl">❌</span>
                        </button>
                    </div>

                    <div className="p-4 border-b border-black/10 dark:border-white/10 flex-shrink-0">
                        <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 max-w-sm mx-auto">
                            <button onClick={() => setActiveTab('active')} className={`${tabButtonBase} ${activeTab === 'active' ? activeTabStyle : inactiveTabStyle}`}>
                                الطلبات الحالية
                            </button>
                            <button onClick={() => setActiveTab('deleted')} className={`${tabButtonBase} ${activeTab === 'deleted' ? activeTabStyle : inactiveTabStyle}`}>
                                الطلبات المحذوفة
                            </button>
                        </div>
                    </div>

                    <div className="p-6 flex-grow overflow-y-auto custom-scrollbar">
                        <OrderList 
                            orders={displayedOrders} 
                            onDelete={onDelete} 
                            onUpdateStatus={onUpdateStatus}
                            onPermanentDelete={onPermanentDelete}
                            onRestore={onRestore}
                            viewType={activeTab}
                        />
                    </div>
                    <div className="flex justify-between items-center p-4 border-t border-black/10 dark:border-white/10 flex-shrink-0 gap-3">
                        <div className="flex items-center gap-3">
                            <button 
                                type="button" 
                                onClick={handleOpenProfits} 
                                className="px-4 py-2.5 rounded-xl transition-colors font-semibold bg-green-500/20 hover:bg-green-500/30 text-green-800 dark:text-green-200 text-sm"
                            >
                                جمع الأرباح
                            </button>
                            <button 
                                type="button" 
                                onClick={handleDownloadOrders} 
                                className="px-4 py-2.5 rounded-xl transition-colors font-semibold bg-blue-500/20 hover:bg-blue-500/30 text-blue-800 dark:text-blue-200 text-sm flex items-center gap-2"
                            >
                                <DownloadIcon className="w-5 h-5" />
                                <span>تحميل الكل</span>
                            </button>
                        </div>
                        <button type="button" onClick={handleClose} className="px-5 py-2.5 rounded-xl transition-colors font-semibold bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 text-gray-800 dark:text-gray-200">إغلاق</button>
                    </div>
                </div>
            </div>
            {isProfitsModalOpen && <ProfitsSummaryModal orders={orders} onClose={() => setIsProfitsModalOpen(false)} />}
        </>
    );
};

export default OrderLogModal;
