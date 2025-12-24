
import React, { useState, useRef, useEffect } from 'react';
import type { Order } from '../types';
import { OrderStatus } from '../types';
import { useAccessibility } from '../contexts/AccessibilityContext';

interface OrderListProps {
  orders: Order[];
  onDelete: (id: number) => void;
  onUpdateStatus: (id: number, status: OrderStatus) => void;
  onPermanentDelete: (id: number) => void;
  onRestore: (id: number) => void;
  viewType: 'active' | 'deleted';
}

const statusClasses: { [key in OrderStatus]: { text: string; dot: string } } = {
  [OrderStatus.Pending]: {
    text: 'text-yellow-600 dark:text-yellow-400',
    dot: 'bg-yellow-500',
  },
  [OrderStatus.Completed]: {
    text: 'text-green-600 dark:text-green-400',
    dot: 'bg-green-500',
  },
  [OrderStatus.Cancelled]: {
    text: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
  },
  [OrderStatus.Replacement]: { 
    text: 'text-orange-600 dark:text-orange-400', 
    dot: 'bg-orange-500' 
  },
  [OrderStatus.NotReceived]: { 
    text: 'text-orange-600 dark:text-orange-400', 
    dot: 'bg-orange-500' 
  },
  [OrderStatus.ProductIssue]: { 
    text: 'text-orange-600 dark:text-orange-400', 
    dot: 'bg-orange-500' 
  },
  [OrderStatus.Damaged]: { 
    text: 'text-orange-600 dark:text-orange-400', 
    dot: 'bg-orange-500' 
  },
};

const CountdownTimer: React.FC<{ targetDate: string }> = ({ targetDate }) => {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const calculateTimeLeft = () => {
            const difference = new Date(targetDate).getTime() - new Date().getTime();
            
            if (difference <= 0) {
                setTimeLeft('منتهي');
                return;
            }

            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((difference / (1000 * 60)) % 60);
            const seconds = Math.floor((difference / 1000) % 60);

            const h = hours.toString().padStart(2, '0');
            const m = minutes.toString().padStart(2, '0');
            const s = seconds.toString().padStart(2, '0');

            if (days > 0) {
                setTimeLeft(`${days} يوم  ${h}:${m}:${s}`);
            } else {
                setTimeLeft(`${h}:${m}:${s}`);
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000); // Update every second

        return () => clearInterval(timer);
    }, [targetDate]);

    return <span className="font-bold text-primary-600 dark:text-primary-400 tabular-nums" dir="ltr">{timeLeft}</span>;
};


const OrderCard: React.FC<{ 
    order: Order; 
    onDelete: (id: number) => void; 
    onUpdateStatus: (id: number, status: OrderStatus) => void; 
    onPermanentDelete: (id: number) => void;
    onRestore: (id: number) => void;
    viewType: 'active' | 'deleted';
}> = ({ order, onDelete, onUpdateStatus, onPermanentDelete, onRestore, viewType }) => {
    const [isProblemMenuOpen, setIsProblemMenuOpen] = useState(false);
    const problemMenuRef = useRef<HTMLDivElement>(null);
    const { speak } = useAccessibility();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (problemMenuRef.current && !problemMenuRef.current.contains(event.target as Node)) {
                setIsProblemMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleProblemSelect = (status: OrderStatus) => {
        onUpdateStatus(order.id, status);
        speak(`تم تحديد مشكلة بالطلب: ${status}`);
        setIsProblemMenuOpen(false);
    };

    const handleUpdateStatus = (status: OrderStatus) => {
      onUpdateStatus(order.id, status);
      speak(`تم تغيير حالة الطلب إلى ${status}`);
    }

    const handleDelete = () => {
      onDelete(order.id);
      speak('تم حذف الطلب');
    }

    const handleRestore = () => {
      onRestore(order.id);
      speak('تم استعادة الطلب');
    }

    const handlePermanentDelete = () => {
      if (window.confirm('هل أنت متأكد من حذف هذا الطلب نهائياً؟ لا يمكن استعادة الطلب بعد الحذف.')) {
        onPermanentDelete(order.id);
        speak('تم حذف الطلب نهائياً');
      }
    }


    return (
        <div className={`glass rounded-2xl shadow-lg overflow-hidden transition-all transform hover:-translate-y-1 hover:shadow-2xl duration-300 ${viewType === 'deleted' ? 'opacity-70' : ''}`}>
            <div className="p-5">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{order.product}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{order.customerName}</p>
                    </div>
                    <div className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-full bg-white/20 dark:bg-black/20 ${statusClasses[order.status].text}`}>
                        <span className={`w-2 h-2 rounded-full ${statusClasses[order.status].dot}`}></span>
                        <span>{order.status}</span>
                    </div>
                </div>
                
                 <div className="mt-4 space-y-2 text-sm text-gray-700 dark:text-gray-300 border-t border-black/10 dark:border-white/10 pt-3">
                    {order.customerUsername && (
                        <div className="flex justify-between">
                            <span className="font-semibold text-gray-500 dark:text-gray-400">يوزر الزبون:</span>
                            <span>{order.customerUsername}</span>
                        </div>
                    )}
                    {order.customerPhone && (
                        <div className="flex justify-between">
                            <span className="font-semibold text-gray-500 dark:text-gray-400">رقم الزبون:</span>
                            <span dir="ltr">{order.customerPhone}</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="font-semibold text-gray-500 dark:text-gray-400">السعر:</span>
                        <span className="font-bold text-primary-600 dark:text-primary-400">{order.price.toLocaleString()} د.ع</span>
                    </div>
                     {order.deliveryFee && order.deliveryFee > 0 && (
                        <div className="flex justify-between">
                            <span className="font-semibold text-gray-500 dark:text-gray-400">التوصيل:</span>
                            <span>{order.deliveryFee.toLocaleString()} د.ع</span>
                        </div>
                     )}
                     <div className="flex justify-between">
                        <span className="font-semibold text-gray-500 dark:text-gray-400">المحافظة:</span>
                        <span>{order.province}</span>
                    </div>
                    {order.region && (
                        <div className="flex justify-between">
                            <span className="font-semibold text-gray-500 dark:text-gray-400">المنطقة:</span>
                            <span>{order.region}</span>
                        </div>
                     )}
                    <div className="flex justify-between">
                        <span className="font-semibold text-gray-500 dark:text-gray-400">المنصة:</span>
                        <span>{order.salesPlatform}</span>
                    </div>
                     <div className="flex justify-between">
                        <span className="font-semibold text-gray-500 dark:text-gray-400">المدة:</span>
                        <span>
                            {order.expirationDate ? (
                                <CountdownTimer targetDate={order.expirationDate} />
                            ) : (
                                order.productDuration
                            )}
                        </span>
                    </div>
                    {order.productWarranty && (
                        <div className="flex justify-between">
                            <span className="font-semibold text-gray-500 dark:text-gray-400">الضمان:</span>
                            <span>{order.productWarranty}</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="font-semibold text-gray-500 dark:text-gray-400">الدفع:</span>
                        <span>{order.paymentMethod}</span>
                    </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex justify-between items-center">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(order.date).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                    <div className="flex items-center gap-2">
                        {viewType === 'active' ? (
                            <>
                                {order.status !== OrderStatus.Completed && order.status !== OrderStatus.Cancelled ? (
                                    <>
                                        <button
                                            onClick={() => handleUpdateStatus(OrderStatus.Completed)}
                                            className="px-3 py-1.5 text-xs font-semibold text-green-800 bg-green-400/50 dark:bg-green-500/30 dark:text-green-200 rounded-lg hover:bg-green-400/70 dark:hover:bg-green-500/50 transition-colors"
                                        >
                                            تأكيد الطلب
                                        </button>
                                        <button
                                            onClick={() => handleUpdateStatus(OrderStatus.Cancelled)}
                                            className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-400/50 dark:bg-red-500/30 dark:text-red-200 rounded-lg hover:bg-red-400/70 dark:hover:bg-red-500/50 transition-colors"
                                        >
                                            إلغاء الطلب
                                        </button>
                                        <div className="relative" ref={problemMenuRef}>
                                            <button
                                                onClick={() => setIsProblemMenuOpen(prev => !prev)}
                                                className="px-3 py-1.5 text-xs font-semibold text-orange-800 bg-orange-400/50 dark:bg-orange-500/30 dark:text-orange-200 rounded-lg hover:bg-orange-400/70 dark:hover:bg-orange-500/50 transition-colors"
                                            >
                                                مشكلة بالطلب
                                            </button>
                                            {isProblemMenuOpen && (
                                                <div className="absolute bottom-full right-0 mb-2 w-48 origin-bottom-right rounded-xl glass shadow-2xl focus:outline-none z-10 animate-scale-in p-1">
                                                    <button onClick={() => handleProblemSelect(OrderStatus.Replacement)} className="w-full text-right block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 rounded-md hover:bg-primary-500/20 transition-colors">استبدال</button>
                                                    <button onClick={() => handleProblemSelect(OrderStatus.NotReceived)} className="w-full text-right block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 rounded-md hover:bg-primary-500/20 transition-colors">غير مستلم</button>
                                                    <button onClick={() => handleProblemSelect(OrderStatus.ProductIssue)} className="w-full text-right block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 rounded-md hover:bg-primary-500/20 transition-colors">مشكلة معينة في المنتج</button>
                                                    <button onClick={() => handleProblemSelect(OrderStatus.Damaged)} className="w-full text-right block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 rounded-md hover:bg-primary-500/20 transition-colors">ضرر في المنتج</button>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                ) : null}

                                <button 
                                    onClick={handleDelete}
                                    className="w-9 h-9 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-400 bg-white/20 hover:bg-red-500/20 hover:text-red-600 dark:bg-black/20 dark:hover:bg-red-500/20 dark:hover:text-red-400 transition-colors"
                                    aria-label="حذف الطلب"
                                >
                                    <span className="text-xl">🗑️</span>
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={handleRestore}
                                    className="px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-400/50 dark:bg-blue-500/30 dark:text-blue-200 rounded-lg hover:bg-blue-400/70 dark:hover:bg-blue-500/50 transition-colors"
                                >
                                    استعادة
                                </button>
                                <button
                                    onClick={handlePermanentDelete}
                                    className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-400/50 dark:bg-red-500/30 dark:text-red-200 rounded-lg hover:bg-red-400/70 dark:hover:bg-red-500/50 transition-colors"
                                >
                                    حذف نهائي
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const OrderList: React.FC<OrderListProps> = ({ orders, onDelete, onUpdateStatus, onPermanentDelete, onRestore, viewType }) => {
  if (orders.length === 0) {
    const message = viewType === 'active' 
        ? { title: 'لا توجد طلبات مسجلة', subtitle: 'سيتم عرض الطلبات هنا بعد إضافتها من النموذج.' }
        : { title: 'لا توجد طلبات محذوفة', subtitle: 'سيتم عرض الطلبات المحذوفة هنا.' };

    return (
      <div className="text-center py-20 flex flex-col items-center justify-center h-full">
        <span className="text-7xl mb-4">📂</span>
        <h2 className="text-2xl font-semibold text-gray-500 dark:text-gray-400">{message.title}</h2>
        <p className="mt-2 text-gray-400 dark:text-gray-500">{message.subtitle}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {orders.map(order => (
        <OrderCard 
            key={order.id} 
            order={order} 
            onDelete={onDelete} 
            onUpdateStatus={onUpdateStatus}
            onPermanentDelete={onPermanentDelete}
            onRestore={onRestore}
            viewType={viewType}
        />
      ))}
    </div>
  );
};

export default OrderList;
