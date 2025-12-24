import React, { useMemo, useState } from 'react';
import type { Order } from '../types';
import { OrderStatus } from '../types';
import OrderList from './OrderList';

interface OrdersDashboardProps {
  orders: Order[];
  onDelete: (id: number) => void;
  onPermanentDelete: (id: number) => void;
  onRestore: (id: number) => void;
  onUpdateStatus: (id: number, status: OrderStatus) => void;
}

const issueStatuses: OrderStatus[] = [
  OrderStatus.Replacement,
  OrderStatus.NotReceived,
  OrderStatus.ProductIssue,
  OrderStatus.Damaged,
];

const OrdersDashboard: React.FC<OrdersDashboardProps> = ({
  orders,
  onDelete,
  onPermanentDelete,
  onRestore,
  onUpdateStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'deleted'>('active');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled' | 'issues'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isProfitsModalOpen, setIsProfitsModalOpen] = useState(false);

  const activeOrders = useMemo(() => orders.filter(order => !order.isDeleted), [orders]);
  const deletedOrders = useMemo(() => orders.filter(order => order.isDeleted), [orders]);

  const filteredOrders = useMemo(() => {
    const baseOrders = activeTab === 'active' ? activeOrders : deletedOrders;
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return baseOrders.filter(order => {
      if (statusFilter === 'pending' && order.status !== OrderStatus.Pending) return false;
      if (statusFilter === 'completed' && order.status !== OrderStatus.Completed) return false;
      if (statusFilter === 'cancelled' && order.status !== OrderStatus.Cancelled) return false;
      if (statusFilter === 'issues' && !issueStatuses.includes(order.status)) return false;

      if (!normalizedSearch) return true;

      const searchable = [
        order.customerName,
        order.customerUsername,
        order.customerPhone,
        order.product,
        order.salesPlatform,
        order.province,
        order.region,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(normalizedSearch);
    });
  }, [activeTab, activeOrders, deletedOrders, searchTerm, statusFilter]);

  const summary = useMemo(() => {
    const completedOrders = activeOrders.filter(order => order.status === OrderStatus.Completed);
    const pendingOrders = activeOrders.filter(order => order.status === OrderStatus.Pending);
    const cancelledOrders = activeOrders.filter(order => order.status === OrderStatus.Cancelled);
    const issueOrders = activeOrders.filter(order => issueStatuses.includes(order.status));

    const totalRevenue = completedOrders.reduce((sum, order) => sum + order.price + (order.deliveryFee || 0), 0);
    const expiredOrders = activeOrders.filter(order => order.expirationDate && new Date(order.expirationDate) <= new Date());

    return {
      totalOrders: activeOrders.length,
      completedOrders: completedOrders.length,
      pendingOrders: pendingOrders.length,
      cancelledOrders: cancelledOrders.length,
      issueOrders: issueOrders.length,
      expiredOrders: expiredOrders.length,
      totalRevenue,
    };
  }, [activeOrders]);

  const handleDownloadOrders = () => {
    const fileContent = orders
      .map(order => {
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
          `--------------------------`,
        ];
        return details.join('\n');
      })
      .join('\n\n');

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

  const SummaryCard: React.FC<{ title: string; value: string; icon: string; accent?: string }> = ({
    title,
    value,
    icon,
    accent,
  }) => (
    <div className="glass rounded-2xl p-4 shadow-md flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${accent || 'bg-white/20 dark:bg-black/20'}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold">{title}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      </div>
    </div>
  );

  const ProfitsSummaryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="fixed inset-0 bg-black/30 z-[60] flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-lg transform transition-all">
        <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">ملخص الأرباح</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition text-gray-800 dark:text-gray-200"
            aria-label="إغلاق"
          >
            <span className="text-xl">❌</span>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-xl bg-primary-500/10 text-center">
            <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300">إجمالي الأرباح</h3>
            <p className="text-4xl font-extrabold text-primary-600 dark:text-primary-400 mt-1">
              {summary.totalRevenue.toLocaleString()} <span className="text-lg font-medium">د.ع</span>
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
            <div className="bg-white/10 dark:bg-black/20 p-4 rounded-xl">
              <div className="text-3xl mb-2">✅</div>
              <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">طلبات مكتملة</h4>
              <p className="text-xl font-bold text-gray-800 dark:text-white">{summary.completedOrders}</p>
            </div>
            <div className="bg-white/10 dark:bg-black/20 p-4 rounded-xl">
              <div className="text-3xl mb-2">❌</div>
              <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">طلبات ملغية</h4>
              <p className="text-xl font-bold text-gray-800 dark:text-white">{summary.cancelledOrders}</p>
            </div>
          </div>
        </div>
        <div className="flex justify-end items-center p-4 border-t border-black/10 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl transition-colors font-semibold bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 text-gray-800 dark:text-gray-200"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <SummaryCard title="إجمالي الطلبات" value={summary.totalOrders.toString()} icon="📦" />
        <SummaryCard title="طلبات قيد التنفيذ" value={summary.pendingOrders.toString()} icon="⏳" accent="bg-yellow-500/20 text-yellow-700 dark:text-yellow-200" />
        <SummaryCard title="طلبات مكتملة" value={summary.completedOrders.toString()} icon="✅" accent="bg-green-500/20 text-green-700 dark:text-green-200" />
        <SummaryCard title="طلبات ملغية" value={summary.cancelledOrders.toString()} icon="❌" accent="bg-red-500/20 text-red-700 dark:text-red-200" />
        <SummaryCard title="مشكلات بالطلبات" value={summary.issueOrders.toString()} icon="⚠️" accent="bg-orange-500/20 text-orange-700 dark:text-orange-200" />
        <SummaryCard title="طلبات منتهية" value={summary.expiredOrders.toString()} icon="⏰" accent="bg-purple-500/20 text-purple-700 dark:text-purple-200" />
      </div>

      <div className="glass rounded-2xl p-5 shadow-lg space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsProfitsModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-green-500/20 hover:bg-green-500/30 text-green-800 dark:text-green-200 font-semibold transition"
            >
              ملخص الأرباح
            </button>
            <button
              type="button"
              onClick={handleDownloadOrders}
              className="px-4 py-2.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-800 dark:text-blue-200 font-semibold transition"
            >
              تحميل الطلبات
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5">
              <button
                onClick={() => setActiveTab('active')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'active' ? 'bg-white/60 dark:bg-black/40 shadow text-primary-600 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20'}`}
              >
                الطلبات الحالية
              </button>
              <button
                onClick={() => setActiveTab('deleted')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'deleted' ? 'bg-white/60 dark:bg-black/40 shadow text-primary-600 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20'}`}
              >
                الطلبات المحذوفة
              </button>
            </div>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value as typeof statusFilter)}
              className="px-3 py-2 rounded-xl bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10 text-sm text-gray-700 dark:text-gray-200"
              aria-label="فلترة حسب الحالة"
            >
              <option value="all">كل الحالات</option>
              <option value="pending">قيد التنفيذ</option>
              <option value="completed">مكتمل</option>
              <option value="cancelled">ملغي</option>
              <option value="issues">مشاكل</option>
            </select>
            <input
              type="text"
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
              placeholder="ابحث عن اسم العميل أو المنتج..."
              className="min-w-[220px] px-3 py-2 rounded-xl bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10 text-sm text-gray-700 dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
            />
          </div>
        </div>

        <OrderList
          orders={filteredOrders}
          onDelete={onDelete}
          onUpdateStatus={onUpdateStatus}
          onPermanentDelete={onPermanentDelete}
          onRestore={onRestore}
          viewType={activeTab}
        />
      </div>

      {isProfitsModalOpen && <ProfitsSummaryModal onClose={() => setIsProfitsModalOpen(false)} />}
    </section>
  );
};

export default OrdersDashboard;
