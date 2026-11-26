// // Backend (Node.js / Express)
// import Razorpay from 'razorpay';

// const razorpay = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID,
//   key_secret: process.env.RAZORPAY_KEY_SECRET,
// });

// app.post('/api/payment/create-order', async (req, res) => {
//   try {
//     const order = await razorpay.orders.create({
//       amount: req.body.amount, // e.g., 19900 (in paise)
//       currency: 'INR',
//       receipt: `receipt_${Date.now()}`,
//     });
//     res.json(order); // Sends { id: "order_xxxxx", amount: 19900, ... }
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });
