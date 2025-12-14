import sgMail from '@sendgrid/mail';

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

interface OrderItem {
  abaya: {
    name: string;
    price: number;
    images?: { url: string }[];
  };
  quantity: number;
  price: number;
  selectedColor?: string;
  isCustom?: boolean;
  customSize?: string;
}

interface ShippingAddress {
  name: string;
  phone: string;
  address: string;
  city: string;
  emirate?: string;
  country: string;
  postalCode?: string;
}

interface OrderConfirmationData {
  orderId: string;
  customerEmail: string;
  customerName: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  orderDate: Date;
}

export const emailService = {
  async sendOrderConfirmation(data: OrderConfirmationData): Promise<boolean> {
    if (!SENDGRID_API_KEY) {
      console.error('SendGrid API key not configured');
      return false;
    }

    const orderNumber = data.orderId.slice(0, 8).toUpperCase();
    const formattedDate = data.orderDate.toLocaleDateString('en-AE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const itemsHtml = data.items.map(item => {
      const imageUrl = item.abaya.images?.[0]?.url || '';
      const imageHtml = imageUrl ? `<img src="${imageUrl}" alt="${item.abaya.name}" style="width: 60px; height: 75px; object-fit: cover; border-radius: 4px; margin-right: 12px;">` : '';
      return `
      <tr>
        <td style="padding: 16px; border-bottom: 1px solid #eee;">
          <div style="display: flex; align-items: center;">
            ${imageHtml}
            <div>
              <strong style="color: #000;">${item.abaya.name}</strong>
              ${item.selectedColor ? `<br><span style="color: #666; font-size: 14px;">Color: ${item.selectedColor}</span>` : ''}
              ${item.isCustom ? `<br><span style="color: #666; font-size: 14px;">Custom Size: ${item.customSize}</span>` : ''}
            </div>
          </div>
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #eee; text-align: center; vertical-align: middle;">${item.quantity}</td>
        <td style="padding: 16px; border-bottom: 1px solid #eee; text-align: right; vertical-align: middle;">AED ${item.price.toLocaleString()}</td>
      </tr>
    `;
    }).join('');

    const addressHtml = (address: ShippingAddress, title: string) => `
      <div style="background: #f9f9f9; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
        <h3 style="margin: 0 0 12px 0; color: #000; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">${title}</h3>
        <p style="margin: 0; color: #333; line-height: 1.6;">
          ${address.name}<br>
          ${address.phone}<br>
          ${address.address}<br>
          ${address.city}${address.emirate ? `, ${address.emirate}` : ''}<br>
          ${address.country}${address.postalCode ? ` ${address.postalCode}` : ''}
        </p>
      </div>
    `;

    const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: #fff;">
        <!-- Header -->
        <div style="background: #000; padding: 32px; text-align: center;">
          <h1 style="margin: 0; color: #FFD700; font-size: 28px; font-weight: 300; letter-spacing: 4px;">THE LAMORAH</h1>
          <p style="margin: 8px 0 0 0; color: #999; font-size: 12px; letter-spacing: 2px;">MEET YOUR ABAYA</p>
        </div>

        <!-- Order Confirmation -->
        <div style="padding: 40px 32px; text-align: center; border-bottom: 1px solid #eee;">
          <div style="font-size: 48px; margin-bottom: 16px;">✓</div>
          <h2 style="margin: 0 0 8px 0; color: #000; font-size: 24px; font-weight: 400;">Order Confirmed</h2>
          <p style="margin: 0; color: #666;">Thank you for your purchase, ${data.customerName}!</p>
        </div>

        <!-- Order Details -->
        <div style="padding: 32px;">
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="color: #666; font-size: 14px;">Order Number</td>
                <td style="text-align: right; color: #000; font-weight: 600; font-size: 18px;">#${orderNumber}</td>
              </tr>
              <tr>
                <td style="color: #666; font-size: 14px; padding-top: 8px;">Order Date</td>
                <td style="text-align: right; color: #000; font-size: 14px; padding-top: 8px;">${formattedDate}</td>
              </tr>
            </table>
          </div>

          <!-- Items -->
          <h3 style="margin: 0 0 16px 0; color: #000; font-size: 16px; font-weight: 500;">Order Items</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <thead>
              <tr style="background: #f5f5f5;">
                <th style="padding: 12px 16px; text-align: left; font-size: 12px; color: #666; text-transform: uppercase;">Item</th>
                <th style="padding: 12px 16px; text-align: center; font-size: 12px; color: #666; text-transform: uppercase;">Qty</th>
                <th style="padding: 12px 16px; text-align: right; font-size: 12px; color: #666; text-transform: uppercase;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <!-- Totals -->
          <div style="background: #000; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="color: #999; font-size: 14px; padding-bottom: 8px;">Subtotal</td>
                <td style="text-align: right; color: #fff; font-size: 14px; padding-bottom: 8px;">AED ${data.subtotal.toLocaleString()}</td>
              </tr>
              <tr>
                <td style="color: #999; font-size: 14px; padding-bottom: 12px;">Shipping</td>
                <td style="text-align: right; color: #4CAF50; font-size: 14px; padding-bottom: 12px;">${data.shippingFee === 0 ? 'FREE' : `AED ${data.shippingFee.toLocaleString()}`}</td>
              </tr>
              <tr style="border-top: 1px solid #333;">
                <td style="color: #FFD700; font-size: 18px; font-weight: 600; padding-top: 12px;">Total</td>
                <td style="text-align: right; color: #FFD700; font-size: 18px; font-weight: 600; padding-top: 12px;">AED ${data.total.toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <!-- Addresses -->
          <div style="display: flex; gap: 16px;">
            ${addressHtml(data.shippingAddress, 'Shipping Address')}
            ${data.billingAddress ? addressHtml(data.billingAddress, 'Billing Address') : ''}
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #f5f5f5; padding: 32px; text-align: center;">
          <p style="margin: 0 0 16px 0; color: #666; font-size: 14px;">
            Questions about your order?<br>
            Contact us at <a href="mailto:support@thelamorah.com" style="color: #000;">support@thelamorah.com</a>
          </p>
          <p style="margin: 0; color: #999; font-size: 12px;">
            © ${new Date().getFullYear()} THE LAMORAH. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
    `;

    const msg = {
      to: data.customerEmail,
      from: {
        email: 'noreply@thelamorah.com',
        name: 'THE LAMORAH',
      },
      subject: `Order Confirmed - #${orderNumber}`,
      html: emailHtml,
    };

    try {
      await sgMail.send(msg);
      console.log(`Order confirmation email sent to ${data.customerEmail}`);
      return true;
    } catch (error: any) {
      console.error('Failed to send order confirmation email:', error.response?.body || error);
      return false;
    }
  },
};
