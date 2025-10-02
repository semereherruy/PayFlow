// controllers/paymentController.js
import axios from "axios";
import FormData from "form-data";
import crypto from "crypto";
import OrderModel from "../models/order.js"; // optional if using MongoDB
import { saveOrder, updateOrder, mapChapaToInternalStatus } from "../utils/orderHelpers.js"; // optional helpers

const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY || "";

export const createPayment = async (req, res) => {
  try {
    const { amount = 100, currency = "ETB", mobile = "", tx_ref = `tx_${Date.now()}`, first_name = "Buyer", last_name = "Test", email = "buyer@example.com", type } = req.body;

    const normalizedType = (type && String(type).trim()) || "test";

    await saveOrder({
      tx_ref,
      amount: Number(amount),
      currency,
      mobile,
      payment_method: normalizedType,
      status: "initialized",
      payment_meta: { createdBy: "chapa-demo" }
    });

    if (!CHAPA_SECRET_KEY) {
      await updateOrder(tx_ref, { status: "pending", payment_meta: { demo: true } });
      return res.json({ ok: true, chapa: { demo: true, message: "CHAPA_SECRET_KEY not set — demo mode" }, tx_ref });
    }

    const baseUrl = "https://api.chapa.co/v1/charges";
    const url = normalizedType ? `${baseUrl}?type=${encodeURIComponent(normalizedType)}` : baseUrl;

    const form = new FormData();
    form.append("amount", amount);
    form.append("currency", currency);
    form.append("tx_ref", tx_ref);
    if (mobile) form.append("mobile", mobile);
    form.append("first_name", first_name);
    form.append("last_name", last_name);
    form.append("email", email);

    const headers = { Authorization: `Bearer ${CHAPA_SECRET_KEY}`, ...form.getHeaders() };

    const resp = await axios.post(url, form, { headers, timeout: 20000 });
    const chapaData = resp.data || {};

    const providerStatus = chapaData?.data?.status || chapaData?.data?.message || "pending";
    const internalStatus = mapChapaToInternalStatus(providerStatus);

    await updateOrder(tx_ref, {
      chapa_ref: chapaData?.data?.reference || chapaData?.data?.id || null,
      status: internalStatus,
      payment_meta: { chapaInit: chapaData }
    });

    return res.json({ ok: true, chapa: chapaData, tx_ref });
  } catch (err) {
    console.error("create-payment error", err?.response?.data || err.message);
    return res.status(500).json({ ok: false, error: err?.response?.data || err.message });
  }
};
