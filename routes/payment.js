// routes/payment.js
import express from "express";
import { createPayment, verifyPayment, webhook, getPayments } from "../controllers/paymentController.js";

const router = express.Router();

router.post("/create-payment", createPayment);
router.get("/verify/:tx_ref", verifyPayment);
router.post("/webhook", express.raw({ type: 'application/json' }), webhook);
router.get("/orders", getPayments);

export default router;
