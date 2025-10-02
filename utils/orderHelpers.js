import Payment from '../models/order.js';

export async function savePayment(orderData) {
  const payment = new Payment(orderData);
  return await payment.save();
}

export async function updatePayment(tx_ref, updateData) {
  return await Payment.findOneAndUpdate({ tx_ref }, { ...updateData, updatedAt: new Date() }, { new: true });
}

export function mapChapaToInternalStatus(chapaStatus) {
  const statusMap = {
    'pending': 'pending',
    'success': 'success',
    'failed': 'failed',
    'cancelled': 'cancelled'
  };
  return statusMap[chapaStatus] || 'pending';
}