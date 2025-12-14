import axios from 'axios';

const ZIINA_API_URL = 'https://api-v2.ziina.com/api';
const ZIINA_API_KEY = process.env.ZIINA_API_KEY;

interface CreatePaymentIntentParams {
  amount: number;
  currencyCode?: string;
  successUrl: string;
  cancelUrl: string;
  message?: string;
  test?: boolean;
}

interface PaymentIntentResponse {
  id: string;
  redirect_url: string;
  status: string;
  amount: number;
  currency_code: string;
  success_url: string;
  cancel_url: string;
}

interface PaymentIntentStatus {
  id: string;
  status: 'requires_payment_instrument' | 'requires_user_action' | 'succeeded' | 'failed';
  amount: number;
  tip_amount?: number;
  fee_amount?: number;
  operation_id?: string;
  latest_error?: {
    code: string;
    message: string;
  } | null;
}

export const ziinaService = {
  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntentResponse> {
    if (!ZIINA_API_KEY) {
      throw new Error('ZIINA_API_KEY is not configured');
    }

    const truncatedMessage = params.message ? params.message.substring(0, 60) : undefined;

    const response = await axios.post(
      `${ZIINA_API_URL}/payment_intent`,
      {
        amount: params.amount,
        currency_code: params.currencyCode || 'AED',
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        message: truncatedMessage,
        test: params.test ?? false,
      },
      {
        headers: {
          'Authorization': `Bearer ${ZIINA_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  },

  async getPaymentIntent(paymentIntentId: string): Promise<PaymentIntentStatus> {
    if (!ZIINA_API_KEY) {
      throw new Error('ZIINA_API_KEY is not configured');
    }

    const response = await axios.get(
      `${ZIINA_API_URL}/payment_intent/${paymentIntentId}`,
      {
        headers: {
          'Authorization': `Bearer ${ZIINA_API_KEY}`,
        },
      }
    );

    return response.data;
  },
};
