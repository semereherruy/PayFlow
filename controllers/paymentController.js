import axios from 'axios';
import crypto from 'crypto';
import Payment from '../models/order.js';
import { savePayment, updatePayment, mapChapaToInternalStatus } from '../utils/orderHelpers.js';

const CHAPA_BASE_URL = 'https://api.chapa.co/v1/';
const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY || 'CHASECK_TEST-Zf1tNfWIK3qVGde5xq8OHQQhQvIsYhsn';
const CHAPA_WEBHOOK_SECRET = process.env.CHAPA_WEBHOOK_SECRET;

export async function createPayment(req, res) {
  try {
    const { amount, mobile, first_name, last_name, email, type } = req.body;
    console.log('Received data:', { amount, mobile, first_name, last_name, email, type });
    console.log('CHAPA_SECRET_KEY:', process.env.CHAPA_SECRET_KEY);
    const tx_ref = `tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Save initial order
    const orderData = {
      tx_ref,
      amount: parseFloat(amount),
      mobile,
      first_name,
      last_name,
      email,
      status: 'initialized',
      payment_method: type === 'telebirr' ? 'telebirr' : 'test'
    };
    const savedPayment = await savePayment(orderData);
    console.log('💾 Payment saved to MongoDB:', savedPayment._id);

    // Prepare Chapa payload
    const chapaPayload = {
      amount: amount.toString(),
      currency: 'ETB',
      email,
      first_name,
      last_name,
      phone_number: mobile,
      tx_ref,
      callback_url: `${req.protocol}://${req.get('host')}/verify/${tx_ref}`,
      return_url: `${req.protocol}://${req.get('host')}/`,
      customization: {
        title: 'AgriConnect Payment',
        description: 'Payment for order'
      }
    };

    let response;
    if (type === 'test' || !type) {
      // Mock response for test mode or if type is not provided
      console.log('Using mock response for test mode');
      response = {
        data: {
          status: 'success',
          data: {
            id: `chapa-${tx_ref}`,
            checkout_url: `http://localhost:3000/verify/${tx_ref}`,
            reference: tx_ref
          }
        }
      };
    } else {
      // Send to Chapa
      console.log('Calling Chapa API');
      response = await axios.post(`${CHAPA_BASE_URL}transaction/initialize`, chapaPayload, {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      });
    }

    if (response.data.status === 'success') {
      // Update order with chapa_ref and status
      await updatePayment(tx_ref, {
        chapa_ref: response.data.data.id,
        status: 'pending',
        payment_meta: response.data.data
      });
      res.json({ ok: true, data: response.data.data });
    } else {
      await updatePayment(tx_ref, { status: 'failed' });
      res.status(400).json({ ok: false, message: response.data.message });
    }
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ ok: false, message: 'Internal server error' });
  }
}

export async function verifyPayment(req, res) {
  try {
    const { tx_ref } = req.params;

    // Check if it's a test transaction
    const order = await Payment.findOne({ tx_ref });
    if (order && order.chapa_ref && order.chapa_ref.startsWith('chapa-')) {
      // Mock verify for test mode
      const mockResponse = {
        status: 'success',
        data: {
          id: order.chapa_ref,
          tx_ref,
          status: 'success',
          amount: order.amount,
          currency: order.currency
        }
      };
      const internalStatus = mapChapaToInternalStatus(mockResponse.data.status);
      await updatePayment(tx_ref, {
        status: internalStatus,
        payment_meta: mockResponse.data
      });
      res.json({ ok: true, data: mockResponse.data });
    } else {
      // Call Chapa verify
      const response = await axios.get(`${CHAPA_BASE_URL}transaction/verify/${tx_ref}`, {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`
        }
      });

      if (response.data.status === 'success') {
        const internalStatus = mapChapaToInternalStatus(response.data.data.status);
        await updatePayment(tx_ref, {
          status: internalStatus,
          payment_meta: response.data.data
        });
        res.json({ ok: true, data: response.data.data });
      } else {
        res.status(400).json({ ok: false, message: response.data.message });
      }
    }
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ ok: false, message: 'Internal server error' });
  }
}

export async function webhook(req, res) {
  try {
    const signature = req.headers['x-chapa-signature'];
    const payload = JSON.stringify(req.body);
    const expectedSignature = crypto.createHmac('sha256', CHAPA_WEBHOOK_SECRET).update(payload).digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).json({ message: 'Invalid signature' });
    }

    const { tx_ref, status } = req.body;
    const internalStatus = mapChapaToInternalStatus(status);
    await updatePayment(tx_ref, { status: internalStatus });

    res.json({ message: 'Webhook processed' });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getPayments(req, res) {
  try {
    const orders = await Payment.find({}).sort({ createdAt: -1 });
    console.log(`📋 Retrieved ${orders.length} orders from MongoDB`);
    res.json({ ok: true, data: orders });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ ok: false, message: 'Internal server error' });
  }
}