# PayFlow

A minimal payment integration demo using the Chapa payment gateway. This project demonstrates how to handle payments in an Ethiopian context, with support for mobile money and other payment methods.

## Features

- **Payment Creation**: Initialize payments with customer details and amount
- **Payment Verification**: Verify transaction status after payment
- **Webhook Handling**: Receive and process payment status updates from Chapa
- **Order Management**: Store and retrieve payment records in MongoDB
- **Test Mode Support**: Mock payments for development and testing
- **Simple Frontend**: HTML form for creating payments

## Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Payment Gateway**: Chapa API
- **Frontend**: Vanilla HTML/JavaScript
- **Other**: Axios for HTTP requests, CORS for cross-origin support

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd payflow
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with the following variables:
   ```
   CHAPA_SECRET_KEY=your_chapa_secret_key_here
   CHAPA_WEBHOOK_SECRET=your_webhook_secret_here
   MONGO_URI=mongodb://localhost:27017/payflow
   PORT=3000
   ```

4. Start the server:
   ```bash
   npm start
   ```

   For development with auto-restart:
   ```bash
   npm run dev
   ```

The server will run at `http://localhost:3000`.

## Usage

1. Open `http://localhost:3000` in your browser
2. Fill out the payment form with:
   - Amount in ETB
   - Mobile number (Ethiopian format)
   - Customer details (first name, last name, email)
   - Payment type (currently supports 'test' mode)
3. Click "Create Payment" to initiate the transaction
4. You'll be redirected to Chapa's checkout page (or a mock page in test mode)
5. After payment, the verification endpoint will update the order status

## API Endpoints

### Create Payment
- **POST** `/create-payment`
- **Body**:
  ```json
  {
    "amount": 100,
    "mobile": "+251911000000",
    "first_name": "Test",
    "last_name": "Buyer",
    "email": "buyer@example.com",
    "type": "test"
  }
  ```
- **Response**: Payment initialization data with checkout URL

### Verify Payment
- **GET** `/verify/:tx_ref`
- **Response**: Payment verification details

### Webhook
- **POST** `/webhook`
- **Headers**: `x-chapa-signature`
- **Body**: Webhook payload from Chapa
- **Response**: Webhook processing confirmation

### Get All Orders
- **GET** `/orders`
- **Response**: List of all payment orders

## Database Schema

The `Payment` model includes:
- `tx_ref`: Unique transaction reference
- `chapa_ref`: Chapa transaction ID
- `amount`: Payment amount
- `currency`: Currency (default: ETB)
- `mobile`: Customer mobile number
- `payment_method`: Payment method used
- `status`: Payment status (initialized, pending, success, failed, etc.)
- `payment_meta`: Additional payment metadata
- `delivery_status`: Order delivery status
- `createdAt`/`updatedAt`: Timestamps

## Environment Variables

- `CHAPA_SECRET_KEY`: Your Chapa API secret key
- `CHAPA_WEBHOOK_SECRET`: Secret for webhook signature verification
- `MONGO_URI`: MongoDB connection string
- `PORT`: Server port (default: 3000)

## Development

The project supports both live Chapa API calls and test mode with mocked responses. In test mode, payments are simulated without actual financial transactions.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC License