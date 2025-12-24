
import type { OrderFormData, Order, OrderStatus } from '../types';

export const sendOrderNotification = async (
  token: string,
  chatId: string,
  orderData: OrderFormData,
  messageFormat: string,
  fieldVisibility: Record<string, boolean>,
  orderId: number
): Promise<void> => {
  let message = messageFormat;

  // Conditionally remove lines from the message format based on visibility
  if (!fieldVisibility.customerName) message = message.replace(/.*\{customerName\}.*\r?\n?/g, '');
  if (!fieldVisibility.customerUsername) message = message.replace(/.*\{customerUsername\}.*\r?\n?/g, '');
  if (!fieldVisibility.customerPhone) message = message.replace(/.*\{customerPhone\}.*\r?\n?/g, '');
  if (!fieldVisibility.product) message = message.replace(/.*\{product\}.*\r?\n?/g, '');
  if (!fieldVisibility.price) message = message.replace(/.*\{price\}.*\r?\n?/g, '');
  if (!fieldVisibility.salesPlatform) message = message.replace(/.*\{salesPlatform\}.*\r?\n?/g, '');
  if (!fieldVisibility.productDuration) message = message.replace(/.*\{productDuration\}.*\r?\n?/g, '');
  if (!fieldVisibility.productWarranty) message = message.replace(/.*\{productWarranty\}.*\r?\n?/g, '');
  if (!fieldVisibility.paymentMethod) message = message.replace(/.*\{paymentMethod\}.*\r?\n?/g, '');
  if (!fieldVisibility.province) message = message.replace(/.*\{province\}.*\r?\n?/g, '');

  // Replace placeholders with data for visible fields
  message = message
    .replace('{orderId}', orderId.toString())
    .replace('{customerName}', orderData.customerName)
    .replace('{customerUsername}', orderData.customerUsername)
    .replace('{customerPhone}', orderData.customerPhone)
    .replace('{product}', orderData.product)
    .replace('{price}', orderData.price.toString())
    .replace('{salesPlatform}', orderData.salesPlatform)
    .replace('{productDuration}', orderData.productDuration)
    .replace('{productWarranty}', orderData.productWarranty)
    .replace('{paymentMethod}', orderData.paymentMethod)
    .replace('{province}', orderData.province)
    .replace('{date}', new Date().toLocaleString('ar-EG'));

  // Handle expirationDate (already conditional, now with visibility check)
  if (orderData.expirationDate && fieldVisibility.expirationDate) {
    message = message.replace('{expirationDate}', `*تاريخ الانتهاء:* ${orderData.expirationDate}`);
  } else {
    message = message.replace(/.*\{expirationDate\}.*\r?\n?/g, '');
  }

  // Handle deliveryFee (already conditional, now with visibility check)
  if (orderData.deliveryFee && orderData.deliveryFee > 0 && fieldVisibility.deliveryFee) {
    message = message.replace('{deliveryFee}', orderData.deliveryFee.toString());
  } else {
     message = message.replace(/.*\{deliveryFee\}.*\r?\n?/g, '');
  }

  // Handle region (conditional)
  if (orderData.region && fieldVisibility.region) {
    message = message.replace('{region}', orderData.region);
  } else {
    message = message.replace(/.*\{region\}.*\r?\n?/g, '');
  }


  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: message.trim(),
      parse_mode: 'Markdown',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.description || 'Failed to send message');
  }
};

export const sendStatusUpdateNotification = async (
  token: string,
  chatId: string,
  order: Order,
  newStatus: OrderStatus
): Promise<void> => {
  const message = `*تحديث حالة الطلب* #${order.id} ⚠️

*الزبون:* ${order.customerName}
*المنتج:* ${order.product}
*السعر:* ${order.price.toLocaleString()} د.ع
*الحالة الجديدة:* ${newStatus}

*تاريخ التحديث:* ${new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}`;

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.description || 'Failed to send status update');
  }
};

export const sendAuthCodeNotification = async (
  token: string,
  chatId: string,
  code: string
): Promise<void> => {
  const message = `*طلب كود دخول جديد* 🔐

*الكود:* \`${code}\`

يرجى نسخ الكود وإرساله للمستخدم ليتمكن من الدخول للنظام.`;

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.description || 'Failed to send auth code');
  }
};

export const sendExpirationNotification = async (
  token: string,
  chatId: string,
  order: Order
): Promise<void> => {
  const message = `*تنبيه: انتهاء مدة المنتج* ⏳

*رقم الطلب:* #${order.id}
*الزبون:* ${order.customerName}
*المنتج:* ${order.product}
*المدة المحددة:* ${order.productDuration}
*تاريخ الانتهاء:* ${new Date(order.expirationDate!).toLocaleString('ar-EG')}

يرجى التواصل مع العميل للتجديد.`;

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.description || 'Failed to send expiration notification');
  }
};
