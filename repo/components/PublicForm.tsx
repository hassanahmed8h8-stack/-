
import React, { useState, useEffect } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { sendOrderNotification } from '../services/telegramService';
import type { OrderFormData, Order } from '../types';
import ToggleSwitch from './ToggleSwitch';

interface PublicFormProps {
    onOrderAdded: (order: Omit<Order, 'id' | 'date' | 'status'>) => void;
}

const iraqProvinces = [
    "بغداد", "البصرة", "نينوى", "أربيل", "السليمانية", "دهوك", 
    "كركوك", "ديالى", "الأنبار", "صلاح الدين", "بابل", "واسط", 
    "كربلاء", "النجف", "القادسية", "المثنى", "ذي قار", "ميسان",
    "لا يوجد"
];

const salesPlatforms = [
    "انستغرام", "فيسبوك", "تليجرام", "واتساب", "تيك توك", 
    "سناب شات", "تويتر / X", "يوتيوب", "متجر إلكتروني", "اخرى"
];

const PublicForm: React.FC<PublicFormProps> = ({ onOrderAdded }) => {
    const { settings } = useSettings();
    const { speak } = useAccessibility();
    const [formData, setFormData] = useState({
        customerName: '',
        customerUsername: '',
        customerPhone: '',
        product: '',
        price: '',
        salesPlatform: 'انستغرام',
        otherSalesPlatform: '',
        productDuration: '',
        productWarranty: 'بدون ضمان',
        otherProductWarranty: '',
        paymentMethod: 'اسيا سيل',
        otherPaymentMethod: '',
        province: 'بغداد',
        deliveryFee: '',
        region: '',
    });

    const [fieldVisibility, setFieldVisibility] = useState({
        customerName: true,
        customerUsername: true,
        customerPhone: true,
        product: true,
        price: true,
        salesPlatform: true,
        productDuration: true,
        productWarranty: true,
        paymentMethod: true,
        province: true,
        deliveryFee: true,
        region: true,
    });

    const [projectType, setProjectType] = useState<'commercial' | 'digital'>('commercial');
    const [showOtherPaymentMethod, setShowOtherPaymentMethod] = useState(false);
    const [showOtherWarranty, setShowOtherWarranty] = useState(false);
    const [showOtherSalesPlatform, setShowOtherSalesPlatform] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        if (projectType === 'digital') {
            setFieldVisibility(prev => ({
                ...prev,
                province: false,
                deliveryFee: false,
                region: false,
            }));
        } else { // commercial
            setFieldVisibility(prev => ({
                ...prev,
                province: true,
                deliveryFee: true,
                region: true,
            }));
        }
    }, [projectType]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleVisibilityChange = (fieldName: keyof typeof fieldVisibility, isVisible: boolean) => {
        setFieldVisibility(prev => ({ ...prev, [fieldName]: isVisible }));
    };

    const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        setFormData(prev => ({ ...prev, paymentMethod: value, otherPaymentMethod: '' }));
        setShowOtherPaymentMethod(value === 'اخرى');
    };
    
    const handleWarrantyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        setFormData(prev => ({ ...prev, productWarranty: value, otherProductWarranty: '' }));
        setShowOtherWarranty(value === 'اخرى');
    };

    const handleSalesPlatformChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        setFormData(prev => ({ ...prev, salesPlatform: value, otherSalesPlatform: '' }));
        setShowOtherSalesPlatform(value === 'اخرى');
    };

    const showNotification = (message: string, type: 'success' | 'error') => {
        setNotification({ message, type });
        speak(message);
        setTimeout(() => setNotification(null), 4000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!settings.telegramToken || !settings.telegramChatId) {
            showNotification('إعدادات بوت تليجرام غير مكتملة.', 'error');
            return;
        }
        
        const fieldsToCheck = [
            'customerName', 'customerUsername', 'customerPhone', 'product', 'price',
            'productDuration', 'province', 'deliveryFee', 'region'
        ] as const;

        for (const field of fieldsToCheck) {
            if (fieldVisibility[field] && String(formData[field]).trim() === '') {
                showNotification('يرجى ملء جميع الحقول الظاهرة.', 'error');
                return;
            }
        }
        
        if (fieldVisibility.paymentMethod && formData.paymentMethod === 'اخرى' && formData.otherPaymentMethod.trim() === '') {
            showNotification('يرجى تحديد طريقة الدفع الأخرى.', 'error');
            return;
        }

        if (fieldVisibility.productWarranty && formData.productWarranty === 'اخرى' && formData.otherProductWarranty.trim() === '') {
            showNotification('يرجى تحديد تفاصيل الضمان.', 'error');
            return;
        }

        if (fieldVisibility.salesPlatform && formData.salesPlatform === 'اخرى' && formData.otherSalesPlatform.trim() === '') {
            showNotification('يرجى تحديد منصة البيع الأخرى.', 'error');
            return;
        }

        if (fieldVisibility.price && (isNaN(Number(formData.price)) || Number(formData.price) <= 0)) {
            showNotification('يرجى إدخال سعر صحيح.', 'error');
            return;
        }
        
        if (fieldVisibility.deliveryFee && formData.deliveryFee && (isNaN(Number(formData.deliveryFee)) || Number(formData.deliveryFee) < 0)) {
            showNotification('يرجى إدخال سعر توصيل صحيح.', 'error');
            return;
        }

        setIsSubmitting(true);
        setNotification(null);

        const paymentMethodValue = formData.paymentMethod === 'اخرى' ? formData.otherPaymentMethod : formData.paymentMethod;
        const warrantyValue = formData.productWarranty === 'اخرى' ? formData.otherProductWarranty : formData.productWarranty;
        const salesPlatformValue = formData.salesPlatform === 'اخرى' ? formData.otherSalesPlatform : formData.salesPlatform;

        const calculateExpirationDate = (durationStr: string): string | undefined => {
            const numberMatch = durationStr.match(/(\d+)/);
            if (!numberMatch) return undefined;

            const value = parseInt(numberMatch[0], 10);
            if (isNaN(value) || value <= 0) return undefined;

            const now = new Date();
            const text = durationStr.toLowerCase();

            // Check keywords for units
            if (text.includes('ثان') || text.includes('ثوان') || text.includes('sec') || text.includes('s')) {
                 now.setSeconds(now.getSeconds() + value);
            } else if (text.includes('دقيق') || text.includes('دقائق') || text.includes('min') || text.includes('m')) {
                 now.setMinutes(now.getMinutes() + value);
            } else if (text.includes('ساع') || text.includes('hour') || text.includes('h')) {
                 now.setHours(now.getHours() + value);
            } else {
                // Default to days if no specific smaller unit is found, or if "day"/"يوم" is found
                now.setDate(now.getDate() + value);
            }

            return now.toISOString();
        };

        const expirationDateString = calculateExpirationDate(formData.productDuration);

        const newOrder: OrderFormData = {
            customerName: formData.customerName,
            customerUsername: formData.customerUsername,
            customerPhone: formData.customerPhone,
            product: formData.product,
            price: Number(formData.price),
            salesPlatform: salesPlatformValue,
            productDuration: formData.productDuration,
            productWarranty: warrantyValue,
            paymentMethod: paymentMethodValue,
            expirationDate: expirationDateString,
            province: formData.province,
            deliveryFee: formData.deliveryFee ? Number(formData.deliveryFee) : undefined,
            region: formData.region,
        };
        
        const visibilityPayload = {
            ...fieldVisibility,
            expirationDate: fieldVisibility.productDuration, // Link expiration date visibility to product duration
        };

        try {
            const ordersRaw = localStorage.getItem('orders-log');
            const existingOrders: Order[] = ordersRaw ? JSON.parse(ordersRaw) : [];
            const orderId = existingOrders.length + 1;

            await sendOrderNotification(settings.telegramToken, settings.telegramChatId, newOrder, settings.telegramMessageFormat, visibilityPayload, orderId);
            
            const orderToLog: Omit<Order, 'id' | 'date' | 'status'> = {
                customerName: newOrder.customerName,
                customerUsername: newOrder.customerUsername,
                customerPhone: newOrder.customerPhone,
                product: newOrder.product,
                price: newOrder.price,
                salesPlatform: newOrder.salesPlatform,
                productDuration: newOrder.productDuration,
                productWarranty: newOrder.productWarranty,
                paymentMethod: newOrder.paymentMethod,
                expirationDate: newOrder.expirationDate,
                province: newOrder.province,
                deliveryFee: newOrder.deliveryFee,
                region: newOrder.region,
            };
            onOrderAdded(orderToLog);

            showNotification('تم إرسال الطلب بنجاح!', 'success');
            setFormData({
                customerName: '',
                customerUsername: '',
                customerPhone: '',
                product: '',
                price: '',
                salesPlatform: 'انستغرام',
                otherSalesPlatform: '',
                productDuration: '',
                productWarranty: 'بدون ضمان',
                otherProductWarranty: '',
                paymentMethod: 'اسيا سيل',
                otherPaymentMethod: '',
                province: 'بغداد',
                deliveryFee: '',
                region: '',
            });
            setShowOtherPaymentMethod(false);
            setShowOtherWarranty(false);
            setShowOtherSalesPlatform(false);
        } catch (error) {
            console.error('Failed to send Telegram notification:', error);
            showNotification('حدث خطأ أثناء إرسال الطلب.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputClasses = "w-full pl-4 pr-12 py-3.5 rounded-xl shadow-inner-sm focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10";
    const projectTypeButtonBase = "flex-1 p-2 rounded-lg transition-colors text-sm font-semibold flex items-center justify-center gap-2";
    const activeProjectTypeStyle = "bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300";
    const inactiveProjectTypeStyle = "text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20";


    return (
        <>
            <div className="glass p-6 md:p-8 rounded-3xl shadow-2xl w-full max-w-lg transition-colors duration-300">
                <header className="text-center mb-8">
                    <div className="flex flex-col items-center justify-center gap-4 mb-6">
                        {settings.logoUrl && (
                            <img 
                                src={settings.logoUrl} 
                                alt="Logo" 
                                className="h-24 w-auto object-contain rounded-3xl shadow-lg" 
                            />
                        )}
                         <h1 className="text-gray-800 dark:text-gray-200 text-3xl font-bold mt-2">
                            {settings.storeName || 'نموذج طلب جديد'}
                        </h1>
                    </div>
                   
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        الرجاء ملء الحقول التالية لإتمام الطلب
                    </p>
                </header>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <span className="text-xl text-gray-400 dark:text-gray-500">👤</span>
                            </div>
                            <input
                                type="text"
                                name="customerName"
                                value={formData.customerName}
                                onChange={handleChange}
                                placeholder="اسم الزبون"
                                className={inputClasses}
                                aria-label="اسم الزبون"
                            />
                        </div>
                        <ToggleSwitch checked={fieldVisibility.customerName} onChange={(c) => handleVisibilityChange('customerName', c)} label="Toggle Customer Name field" />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <span className="text-xl text-gray-400 dark:text-gray-500">@</span>
                            </div>
                            <input
                                type="text"
                                name="customerUsername"
                                value={formData.customerUsername}
                                onChange={handleChange}
                                placeholder="يوزر الزبون"
                                className={inputClasses}
                                aria-label="يوزر الزبون"
                            />
                        </div>
                        <ToggleSwitch checked={fieldVisibility.customerUsername} onChange={(c) => handleVisibilityChange('customerUsername', c)} label="Toggle Customer Username field" />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <span className="text-xl text-gray-400 dark:text-gray-500">📞</span>
                            </div>
                            <input
                                type="text"
                                name="customerPhone"
                                value={formData.customerPhone}
                                onChange={handleChange}
                                placeholder="رقم الزبون"
                                className={inputClasses}
                                aria-label="رقم الزبون"
                            />
                        </div>
                        <ToggleSwitch checked={fieldVisibility.customerPhone} onChange={(c) => handleVisibilityChange('customerPhone', c)} label="Toggle Customer Phone field" />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <span className="text-xl text-gray-400 dark:text-gray-500">📦</span>
                            </div>
                            <input
                                type="text"
                                name="product"
                                value={formData.product}
                                onChange={handleChange}
                                placeholder="اسم المنتج"
                                className={inputClasses}
                                aria-label="اسم المنتج"
                            />
                        </div>
                        <ToggleSwitch checked={fieldVisibility.product} onChange={(c) => handleVisibilityChange('product', c)} label="Toggle Product field" />
                    </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="flex items-center gap-3">
                            <div className="relative flex-grow">
                                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                    <span className="text-xl text-gray-400 dark:text-gray-500">💰</span>
                                </div>
                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleChange}
                                    placeholder="السعر (د.ع)"
                                    className={`${inputClasses} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                                    aria-label="سعر المنتج"
                                />
                            </div>
                            <ToggleSwitch checked={fieldVisibility.price} onChange={(c) => handleVisibilityChange('price', c)} label="Toggle Price field" />
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                    <span className="text-xl text-gray-400 dark:text-gray-500">🕒</span>
                                </div>
                                <input
                                    type="text"
                                    name="productDuration"
                                    value={formData.productDuration}
                                    onChange={handleChange}
                                    placeholder="مدة المنتج (مثال: 30 يوم)"
                                    className={inputClasses}
                                    aria-label="مدة المنتج"
                                />
                            </div>
                            <ToggleSwitch checked={fieldVisibility.productDuration} onChange={(c) => handleVisibilityChange('productDuration', c)} label="Toggle Product Duration field" />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none z-10">
                                <span className="text-xl text-gray-400 dark:text-gray-500">🛡️</span>
                            </div>
                            <select
                                name="productWarranty"
                                value={formData.productWarranty}
                                onChange={handleWarrantyChange}
                                className={`${inputClasses} appearance-none`}
                                aria-label="ضمان المنتج"
                            >
                                <option value="بدون ضمان">بدون ضمان</option>
                                <option value="ضمان مدى الحياة">ضمان مدى الحياة</option>
                                <option value="اخرى">اخرى</option>
                            </select>
                            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </div>
                        <ToggleSwitch checked={fieldVisibility.productWarranty} onChange={(c) => handleVisibilityChange('productWarranty', c)} label="Toggle Product Warranty field" />
                    </div>
                    {showOtherWarranty && (
                        <div className="relative animate-scale-in">
                            <input
                                type="text"
                                name="otherProductWarranty"
                                value={formData.otherProductWarranty}
                                onChange={handleChange}
                                placeholder="يرجى تحديد تفاصيل الضمان"
                                className={inputClasses}
                                aria-label="تفاصيل ضمان أخرى"
                                required
                            />
                        </div>
                    )}


                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="flex items-center gap-3">
                            <div className="relative flex-grow">
                                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none z-10">
                                    <span className="text-xl text-gray-400 dark:text-gray-500">📍</span>
                                </div>
                                <select
                                    name="province"
                                    value={formData.province}
                                    onChange={handleChange}
                                    className={`${inputClasses} appearance-none`}
                                    aria-label="المحافظة"
                                >
                                    {iraqProvinces.map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                                    <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                    </svg>
                                </div>
                            </div>
                            <ToggleSwitch checked={fieldVisibility.province} onChange={(c) => handleVisibilityChange('province', c)} label="Toggle Province field" disabled={projectType === 'digital'}/>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                    <span className="text-xl text-gray-400 dark:text-gray-500">🚚</span>
                                </div>
                                <input
                                    type="number"
                                    name="deliveryFee"
                                    value={formData.deliveryFee}
                                    onChange={handleChange}
                                    placeholder="سعر التوصيل"
                                    className={`${inputClasses} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                                    aria-label="سعر التوصيل"
                                />
                            </div>
                            <ToggleSwitch checked={fieldVisibility.deliveryFee} onChange={(c) => handleVisibilityChange('deliveryFee', c)} label="Toggle Delivery Fee field" disabled={projectType === 'digital'}/>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <span className="text-xl text-gray-400 dark:text-gray-500">🗺️</span>
                            </div>
                            <input
                                type="text"
                                name="region"
                                value={formData.region}
                                onChange={handleChange}
                                placeholder="اسم المنطقة"
                                className={inputClasses}
                                aria-label="اسم المنطقة"
                            />
                        </div>
                        <ToggleSwitch checked={fieldVisibility.region} onChange={(c) => handleVisibilityChange('region', c)} label="Toggle Region field" disabled={projectType === 'digital'}/>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none z-10">
                                <span className="text-xl text-gray-400 dark:text-gray-500">🏪</span>
                            </div>
                            <select
                                name="salesPlatform"
                                value={formData.salesPlatform}
                                onChange={handleSalesPlatformChange}
                                className={`${inputClasses} appearance-none`}
                                aria-label="منصة البيع"
                            >
                                {salesPlatforms.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </div>
                        <ToggleSwitch checked={fieldVisibility.salesPlatform} onChange={(c) => handleVisibilityChange('salesPlatform', c)} label="Toggle Sales Platform field" />
                    </div>
                     {showOtherSalesPlatform && (
                        <div className="relative animate-scale-in">
                            <input
                                type="text"
                                name="otherSalesPlatform"
                                value={formData.otherSalesPlatform}
                                onChange={handleChange}
                                placeholder="يرجى تحديد منصة البيع"
                                className={inputClasses}
                                aria-label="منصة بيع أخرى"
                                required
                            />
                        </div>
                    )}

                    <div className="flex items-center gap-3">
                        <div className="relative flex-grow">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none z-10">
                                <span className="text-xl text-gray-400 dark:text-gray-500">💳</span>
                            </div>
                            <select
                                name="paymentMethod"
                                value={formData.paymentMethod}
                                onChange={handlePaymentMethodChange}
                                className={`${inputClasses} appearance-none`}
                                aria-label="طريقة الدفع"
                            >
                                <option value="اسيا سيل">اسيا سيل</option>
                                <option value="زين كاش">زين كاش</option>
                                <option value="ماستر الرافدين">ماستر الرافدين</option>
                                <option value="دفع كاش">دفع كاش</option>
                                <option value="FIB مصرف العراق الاول">FIB مصرف العراق الاول</option>
                                <option value="ايتونز">ايتونز</option>
                                <option value="اخرى">اخرى</option>
                            </select>
                            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </div>
                        <ToggleSwitch checked={fieldVisibility.paymentMethod} onChange={(c) => handleVisibilityChange('paymentMethod', c)} label="Toggle Payment Method field" />
                    </div>

                    {showOtherPaymentMethod && (
                        <div className="relative animate-scale-in">
                            <input
                                type="text"
                                name="otherPaymentMethod"
                                value={formData.otherPaymentMethod}
                                onChange={handleChange}
                                placeholder="يرجى تحديد طريقة الدفع"
                                className={inputClasses}
                                aria-label="طريقة دفع أخرى"
                                required
                            />
                        </div>
                    )}
                    
                     <div className="pt-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">نوع المشروع</label>
                        <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                            <button 
                                type="button" 
                                onClick={() => setProjectType('commercial')} 
                                className={`${projectTypeButtonBase} ${projectType === 'commercial' ? activeProjectTypeStyle : inactiveProjectTypeStyle}`}>
                                <span className="text-lg">🛒</span> تجاري
                            </button>
                            <button 
                                type="button" 
                                onClick={() => setProjectType('digital')} 
                                className={`${projectTypeButtonBase} ${projectType === 'digital' ? activeProjectTypeStyle : inactiveProjectTypeStyle}`}>
                                <span className="text-lg">💻</span> رقمي
                            </button>
                        </div>
                    </div>
                   
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full mt-6 bg-primary-600 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-800 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
                    >
                        {isSubmitting ? 'جار الإرسال...' : 'إرسال إلى البوت'}
                    </button>
                </form>
            </div>
            {notification && (
                 <div className={`fixed top-5 left-1/2 flex items-center gap-3 py-3 px-5 rounded-2xl shadow-lg text-white animate-slide-down glass border-none ${notification.type === 'success' ? 'bg-green-500/50' : 'bg-red-500/50'}`}>
                    {notification.type === 'success' ? <span className="text-2xl">✅</span> : <span className="text-2xl">⚠️</span>}
                    <span className="font-semibold">{notification.message}</span>
                </div>
            )}
        </>
    );
};

export default PublicForm;
