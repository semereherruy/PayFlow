import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  tx_ref: { type: String, unique: true },
  chapa_ref: { type: String, default: null },
  amount: Number,
  currency: { type: String, default: "ETB" },
  mobile: String,
  payment_method: { type: String, default: null },
  status: { type: String, enum: ['initialized', 'pending', 'success', 'failed', 'released', 'completed', 'cancelled'], default: 'initialized' },
  payment_meta: { type: Object, default: {} },
  delivery_status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

orderSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("Payment", orderSchema);
