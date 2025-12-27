import { MailerSend, EmailParams, Sender, Recipient } from "mailersend";

// Initialize MailerSend client
const mailerSend = new MailerSend({
  apiKey: process.env.MAILERSEND_API_TOKEN || "",
});

// Get sender details from environment variables
const getSender = () => {
  return new Sender(
    process.env.MAILERSEND_FROM_EMAIL || "noreply@linkmylogistics.com",
    process.env.MAILERSEND_FROM_NAME || "Link My Logistics"
  );
};

/**
 * Send order confirmation email to customer
 * @param {Object} options
 * @param {string} options.customerEmail - Customer's email address
 * @param {Object} options.order - Order data object
 * @returns {Promise<Object>} MailerSend response
 */
export async function sendOrderConfirmationEmail({ customerEmail, order }) {
  try {
    // Validate API token
    if (!process.env.MAILERSEND_API_TOKEN) {
      console.warn("MAILERSEND_API_TOKEN not configured, skipping email");
      return null;
    }

    // Validate email address
    if (!customerEmail || !customerEmail.includes("@")) {
      console.warn(`Invalid email address: ${customerEmail}`);
      return null;
    }

    const sender = getSender();
    const recipients = [new Recipient(customerEmail, "Customer")];

    // Format order date
    const orderDate = order.created
      ? new Date(order.created).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleDateString();

    // Create HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Order Confirmation</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; border-radius: 8px; padding: 30px; margin-bottom: 20px;">
            <h1 style="color: #0a85ea; margin-top: 0;">Order Confirmation</h1>
            <p style="font-size: 16px;">Thank you for your order! Your CFS order has been successfully created.</p>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Order Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Order ID:</td>
                <td style="padding: 8px 0;">${order.id || "N/A"}</td>
              </tr>
              ${order.igmNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">IGM No:</td>
                <td style="padding: 8px 0;">${order.igmNo}</td>
              </tr>
              ` : ""}
              ${order.blNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">BL No:</td>
                <td style="padding: 8px 0;">${order.blNo}</td>
              </tr>
              ` : ""}
              ${order.itemNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Item No:</td>
                <td style="padding: 8px 0;">${order.itemNo}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                <td style="padding: 8px 0;">
                  <span style="background-color: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 4px; font-size: 14px;">
                    ${order.status || "Pending"}
                  </span>
                </td>
              </tr>
              ${order.deliveryType ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Delivery Type:</td>
                <td style="padding: 8px 0;">${order.deliveryType}</td>
              </tr>
              ` : ""}
              ${order.consigneeName ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Consignee:</td>
                <td style="padding: 8px 0;">${order.consigneeName}</td>
              </tr>
              ` : ""}
              ${order.chaName ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">CHA Name:</td>
                <td style="padding: 8px 0;">${order.chaName}</td>
              </tr>
              ` : ""}
              ${order.shipping_line ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Shipping Line:</td>
                <td style="padding: 8px 0;">${order.shipping_line}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Order Date:</td>
                <td style="padding: 8px 0;">${orderDate}</td>
              </tr>
            </table>
          </div>

          ${order.orderDescription ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Description</h3>
            <p style="margin: 0; white-space: pre-wrap;">${order.orderDescription}</p>
          </div>
          ` : ""}

          <div style="background-color: #f0f9ff; border-left: 4px solid #0a85ea; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px;">
              <strong>Next Steps:</strong> Your order is now pending approval. You will receive an update once the merchant reviews and accepts your order.
            </p>
          </div>

          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #e0e0e0; margin-top: 30px;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              If you have any questions, please contact our support team.
            </p>
            <p style="color: #666; font-size: 12px; margin: 10px 0 0 0;">
              This is an automated email. Please do not reply.
            </p>
          </div>
        </body>
      </html>
    `;

    // Plain text version (fallback)
    const textContent = `
Order Confirmation

Thank you for your order! Your CFS order has been successfully created.

Order Details:
- Order ID: ${order.id || "N/A"}
${order.igmNo ? `- IGM No: ${order.igmNo}` : ""}
${order.blNo ? `- BL No: ${order.blNo}` : ""}
${order.itemNo ? `- Item No: ${order.itemNo}` : ""}
- Status: ${order.status || "Pending"}
${order.deliveryType ? `- Delivery Type: ${order.deliveryType}` : ""}
${order.consigneeName ? `- Consignee: ${order.consigneeName}` : ""}
${order.chaName ? `- CHA Name: ${order.chaName}` : ""}
${order.shipping_line ? `- Shipping Line: ${order.shipping_line}` : ""}
- Order Date: ${orderDate}

${order.orderDescription ? `Description:\n${order.orderDescription}\n` : ""}

Next Steps: Your order is now pending approval. You will receive an update once the merchant reviews and accepts your order.

If you have any questions, please contact our support team.
This is an automated email. Please do not reply.
    `.trim();

    // Create email parameters
    const emailParams = new EmailParams()
      .setFrom(sender)
      .setTo(recipients)
      .setReplyTo(sender)
      .setSubject(`Order Confirmation - Order #${order.id || "N/A"}`)
      .setHtml(htmlContent)
      .setText(textContent);

    // Send email
    const response = await mailerSend.email.send(emailParams);
    
    console.log("Order confirmation email sent successfully:", response);
    return response;
  } catch (error) {
    // Log error but don't throw - we don't want email failures to break order creation
    console.error("Error sending order confirmation email:", error);
    return null;
  }
}

/**
 * Send order status update email to customer
 * @param {Object} options
 * @param {string} options.customerEmail - Customer's email address
 * @param {Object} options.order - Order data object
 * @param {string} options.previousStatus - Previous order status
 * @returns {Promise<Object>} MailerSend response
 */
export async function sendOrderStatusUpdateEmail({ customerEmail, order, previousStatus }) {
  try {
    // Validate API token
    if (!process.env.MAILERSEND_API_TOKEN) {
      console.warn("MAILERSEND_API_TOKEN not configured, skipping email");
      return null;
    }

    // Validate email address
    if (!customerEmail || !customerEmail.includes("@")) {
      console.warn(`Invalid email address: ${customerEmail}`);
      return null;
    }

    const sender = getSender();
    const recipients = [new Recipient(customerEmail, "Customer")];

    // Status color mapping
    const statusColors = {
      Pending: { bg: "#fef3c7", text: "#92400e" },
      Accepted: { bg: "#d1fae5", text: "#065f46" },
      Rejected: { bg: "#fee2e2", text: "#991b1b" },
      "In Progress": { bg: "#dbeafe", text: "#1e40af" },
      Completed: { bg: "#e5e7eb", text: "#374151" },
    };

    const statusColor = statusColors[order.status] || statusColors.Pending;

    // Create HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Order Status Update</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; border-radius: 8px; padding: 30px; margin-bottom: 20px;">
            <h1 style="color: #0a85ea; margin-top: 0;">Order Status Update</h1>
            <p style="font-size: 16px;">Your order status has been updated.</p>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Order Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Order ID:</td>
                <td style="padding: 8px 0;">${order.id || "N/A"}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Previous Status:</td>
                <td style="padding: 8px 0;">${previousStatus || "N/A"}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">New Status:</td>
                <td style="padding: 8px 0;">
                  <span style="background-color: ${statusColor.bg}; color: ${statusColor.text}; padding: 4px 8px; border-radius: 4px; font-size: 14px; font-weight: bold;">
                    ${order.status || "Pending"}
                  </span>
                </td>
              </tr>
            </table>
          </div>

          ${order.reason ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Update Notes</h3>
            <p style="margin: 0; white-space: pre-wrap;">${order.reason}</p>
          </div>
          ` : ""}

          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #e0e0e0; margin-top: 30px;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              If you have any questions, please contact our support team.
            </p>
          </div>
        </body>
      </html>
    `;

    // Plain text version
    const textContent = `
Order Status Update

Your order status has been updated.

Order Details:
- Order ID: ${order.id || "N/A"}
- Previous Status: ${previousStatus || "N/A"}
- New Status: ${order.status || "Pending"}

${order.reason ? `Update Notes:\n${order.reason}\n` : ""}

If you have any questions, please contact our support team.
    `.trim();

    // Create email parameters
    const emailParams = new EmailParams()
      .setFrom(sender)
      .setTo(recipients)
      .setReplyTo(sender)
      .setSubject(`Order Status Update - Order #${order.id || "N/A"}`)
      .setHtml(htmlContent)
      .setText(textContent);

    // Send email
    const response = await mailerSend.email.send(emailParams);
    
    console.log("Order status update email sent successfully:", response);
    return response;
  } catch (error) {
    console.error("Error sending order status update email:", error);
    return null;
  }
}

/**
 * Send new order notification email to merchant/service provider
 * @param {Object} options
 * @param {string} options.merchantEmail - Merchant's email address
 * @param {Object} options.order - Order data object
 * @param {Object} options.customer - Customer data object
 * @param {Object} options.serviceProvider - Service provider data object
 * @returns {Promise<Object>} MailerSend response
 */
export async function sendMerchantOrderNotificationEmail({ merchantEmail, order, customer, serviceProvider }) {
  try {
    // Validate API token
    if (!process.env.MAILERSEND_API_TOKEN) {
      console.warn("MAILERSEND_API_TOKEN not configured, skipping email");
      return null;
    }

    // Validate email address
    if (!merchantEmail || !merchantEmail.includes("@")) {
      console.warn(`Invalid email address: ${merchantEmail}`);
      return null;
    }

    const sender = getSender();
    const recipients = [new Recipient(merchantEmail, "Merchant")];

    // Format order date
    const orderDate = order.created
      ? new Date(order.created).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleDateString();

    // Get customer name
    const customerName = customer
      ? customer.name ||
        customer.username ||
        `${(customer.firstname || "").trim()} ${(customer.lastname || "").trim()}`.trim() ||
        customer.email ||
        "Customer"
      : "Customer";

    // Get service provider name
    const providerName = serviceProvider?.title || "Service Provider";

    // Create HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Order Notification</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #0a85ea; border-radius: 8px; padding: 30px; margin-bottom: 20px; color: white;">
            <h1 style="color: white; margin-top: 0;">New Order Request</h1>
            <p style="font-size: 16px; margin: 0;">A customer has requested your service!</p>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Order Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Order ID:</td>
                <td style="padding: 8px 0;">${order.id || "N/A"}</td>
              </tr>
              ${order.igmNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">IGM No:</td>
                <td style="padding: 8px 0;">${order.igmNo}</td>
              </tr>
              ` : ""}
              ${order.blNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">BL No:</td>
                <td style="padding: 8px 0;">${order.blNo}</td>
              </tr>
              ` : ""}
              ${order.itemNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Item No:</td>
                <td style="padding: 8px 0;">${order.itemNo}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                <td style="padding: 8px 0;">
                  <span style="background-color: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 4px; font-size: 14px;">
                    ${order.status || "Pending"}
                  </span>
                </td>
              </tr>
              ${order.deliveryType ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Delivery Type:</td>
                <td style="padding: 8px 0;">${order.deliveryType}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Order Date:</td>
                <td style="padding: 8px 0;">${orderDate}</td>
              </tr>
            </table>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Customer Information</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Customer Name:</td>
                <td style="padding: 8px 0;">${customerName}</td>
              </tr>
              ${customer?.email ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Email:</td>
                <td style="padding: 8px 0;">${customer.email}</td>
              </tr>
              ` : ""}
              ${order.consigneeName ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Consignee:</td>
                <td style="padding: 8px 0;">${order.consigneeName}</td>
              </tr>
              ` : ""}
              ${order.chaName ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">CHA Name:</td>
                <td style="padding: 8px 0;">${order.chaName}</td>
              </tr>
              ` : ""}
              ${order.shipping_line ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Shipping Line:</td>
                <td style="padding: 8px 0;">${order.shipping_line}</td>
              </tr>
              ` : ""}
            </table>
          </div>

          ${order.orderDescription ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Order Description</h3>
            <p style="margin: 0; white-space: pre-wrap;">${order.orderDescription}</p>
          </div>
          ` : ""}

          ${order.fromDate || order.toDate ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Important Dates</h3>
            <table style="width: 100%; border-collapse: collapse;">
              ${order.fromDate ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">From Date:</td>
                <td style="padding: 8px 0;">${new Date(order.fromDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}</td>
              </tr>
              ` : ""}
              ${order.toDate ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">To Date:</td>
                <td style="padding: 8px 0;">${new Date(order.toDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}</td>
              </tr>
              ` : ""}
              ${order.eta ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">ETA:</td>
                <td style="padding: 8px 0;">${new Date(order.eta).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}</td>
              </tr>
              ` : ""}
            </table>
          </div>
          ` : ""}

          <div style="background-color: #fff7ed; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
              <strong>Action Required:</strong> Please review this order and update its status to "Accepted" or "Rejected" based on your availability and requirements.
            </p>
          </div>

          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #e0e0e0; margin-top: 30px;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              Please log into your dashboard to review and respond to this order.
            </p>
          </div>
        </body>
      </html>
    `;

    // Plain text version
    const textContent = `
New Order Request

A customer has requested your service!

Order Details:
- Order ID: ${order.id || "N/A"}
${order.igmNo ? `- IGM No: ${order.igmNo}` : ""}
${order.blNo ? `- BL No: ${order.blNo}` : ""}
${order.itemNo ? `- Item No: ${order.itemNo}` : ""}
- Status: ${order.status || "Pending"}
${order.deliveryType ? `- Delivery Type: ${order.deliveryType}` : ""}
- Order Date: ${orderDate}

Customer Information:
- Customer Name: ${customerName}
${customer?.email ? `- Email: ${customer.email}` : ""}
${order.consigneeName ? `- Consignee: ${order.consigneeName}` : ""}
${order.chaName ? `- CHA Name: ${order.chaName}` : ""}
${order.shipping_line ? `- Shipping Line: ${order.shipping_line}` : ""}

${order.orderDescription ? `Order Description:\n${order.orderDescription}\n` : ""}

${order.fromDate || order.toDate ? `Important Dates:\n${order.fromDate ? `- From Date: ${new Date(order.fromDate).toLocaleDateString()}\n` : ""}${order.toDate ? `- To Date: ${new Date(order.toDate).toLocaleDateString()}\n` : ""}${order.eta ? `- ETA: ${new Date(order.eta).toLocaleDateString()}\n` : ""}` : ""}

Action Required: Please review this order and update its status to "Accepted" or "Rejected" based on your availability and requirements.

Please log into your dashboard to review and respond to this order.
    `.trim();

    // Create email parameters
    const emailParams = new EmailParams()
      .setFrom(sender)
      .setTo(recipients)
      .setReplyTo(sender)
      .setSubject(`New Order Request - Order #${order.id || "N/A"}`)
      .setHtml(htmlContent)
      .setText(textContent);

    // Send email
    const response = await mailerSend.email.send(emailParams);
    
    console.log("Merchant order notification email sent successfully:", response);
    return response;
  } catch (error) {
    console.error("Error sending merchant order notification email:", error);
    return null;
  }
}

/**
 * Send service request confirmation email to customer
 * @param {Object} options
 * @param {string} options.customerEmail - Customer's email address
 * @param {Object} options.request - Service request data object
 * @returns {Promise<Object>} MailerSend response
 */
export async function sendServiceRequestConfirmationEmail({ customerEmail, request }) {
  try {
    // Validate API token
    if (!process.env.MAILERSEND_API_TOKEN) {
      console.warn("MAILERSEND_API_TOKEN not configured, skipping email");
      return null;
    }

    // Validate email address
    if (!customerEmail || !customerEmail.includes("@")) {
      console.warn(`Invalid email address: ${customerEmail}`);
      return null;
    }

    const sender = getSender();
    const recipients = [new Recipient(customerEmail, "Customer")];

    // Format request date
    const requestDate = request.created
      ? new Date(request.created).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleDateString();

    // Create HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Service Request Confirmation</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; border-radius: 8px; padding: 30px; margin-bottom: 20px;">
            <h1 style="color: #0a85ea; margin-top: 0;">Service Request Confirmation</h1>
            <p style="font-size: 16px;">Thank you for your service request! Your EIR Copy service request has been successfully created.</p>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Request Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Request ID:</td>
                <td style="padding: 8px 0;">${request.id || "N/A"}</td>
              </tr>
              ${request.order ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Order ID:</td>
                <td style="padding: 8px 0;">${typeof request.order === "object" ? request.order.id : request.order}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Service Type:</td>
                <td style="padding: 8px 0;">EIR Copy</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                <td style="padding: 8px 0;">
                  <span style="background-color: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 4px; font-size: 14px;">
                    ${request.status || "Pending"}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Request Date:</td>
                <td style="padding: 8px 0;">${requestDate}</td>
              </tr>
            </table>
          </div>

          ${request.customerRemarks ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Your Remarks</h3>
            <p style="margin: 0; white-space: pre-wrap;">${request.customerRemarks}</p>
          </div>
          ` : ""}

          <div style="background-color: #f0f9ff; border-left: 4px solid #0a85ea; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px;">
              <strong>Next Steps:</strong> Your service request is now pending approval. You will receive an update once the merchant reviews and processes your request.
            </p>
          </div>

          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #e0e0e0; margin-top: 30px;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              If you have any questions, please contact our support team.
            </p>
            <p style="color: #666; font-size: 12px; margin: 10px 0 0 0;">
              This is an automated email. Please do not reply.
            </p>
          </div>
        </body>
      </html>
    `;

    // Plain text version
    const textContent = `
Service Request Confirmation - Request #${request.id || "N/A"}

Dear Customer,

Thank you for your service request! Your EIR Copy service request has been successfully created.

Request Details:
- Request ID: ${request.id || "N/A"}
${request.order ? `- Order ID: ${typeof request.order === "object" ? request.order.id : request.order}` : ""}
- Service Type: EIR Copy
- Status: ${request.status || "Pending"}
- Request Date: ${requestDate}

${request.customerRemarks ? `Your Remarks:\n${request.customerRemarks}\n` : ""}

Next Steps: Your service request is now pending approval. You will receive an update once the merchant reviews and processes your request.

If you have any questions, please contact our support team.
This is an automated email. Please do not reply.
    `.trim();

    // Create email parameters
    const emailParams = new EmailParams()
      .setFrom(sender)
      .setTo(recipients)
      .setReplyTo(sender)
      .setSubject(`Service Request Confirmation - Request #${request.id || "N/A"}`)
      .setHtml(htmlContent)
      .setText(textContent);

    // Send email
    const response = await mailerSend.email.send(emailParams);
    
    console.log("Service request confirmation email sent successfully:", response);
    return response;
  } catch (error) {
    // Log error but don't throw - we don't want email failures to break request creation
    console.error("Error sending service request confirmation email:", error);
    return null;
  }
}

/**
 * Send service request notification email to merchant/service provider
 * @param {Object} options
 * @param {string} options.merchantEmail - Merchant's email address
 * @param {string} options.merchantName - Merchant's name
 * @param {string} options.customerName - Name of the customer who created the request
 * @param {Object} options.request - Service request data object
 * @param {Object} options.order - Order data object
 * @param {string} options.serviceProviderName - Name of the service provider
 * @returns {Promise<Object>} MailerSend response
 */
export async function sendMerchantServiceRequestNotificationEmail({
  merchantEmail,
  merchantName,
  customerName,
  request,
  order,
  serviceProviderName,
}) {
  try {
    // Validate API token
    if (!process.env.MAILERSEND_API_TOKEN) {
      console.warn("MAILERSEND_API_TOKEN not configured, skipping merchant email");
      return null;
    }

    // Validate email address
    if (!merchantEmail || !merchantEmail.includes("@")) {
      console.warn(`Invalid merchant email address: ${merchantEmail}`);
      return null;
    }

    const sender = getSender();
    const recipients = [new Recipient(merchantEmail, merchantName)];

    // Format request date
    const requestDate = request.created
      ? new Date(request.created).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleDateString();

    // Create HTML email template for merchant
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Service Request</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #0a85ea; border-radius: 8px; padding: 30px; margin-bottom: 20px; color: white;">
            <h1 style="color: white; margin-top: 0;">New Service Request</h1>
            <p style="font-size: 16px; margin: 0;">A customer has submitted a new service request!</p>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Request Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">Request ID:</td>
                <td style="padding: 8px 0;">${request.id || "N/A"}</td>
              </tr>
              ${request.order ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Order ID:</td>
                <td style="padding: 8px 0;">${typeof request.order === "object" ? request.order.id : request.order}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Service Type:</td>
                <td style="padding: 8px 0;">EIR Copy</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Customer:</td>
                <td style="padding: 8px 0;">${customerName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                <td style="padding: 8px 0;">
                  <span style="background-color: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 4px; font-size: 14px;">
                    ${request.status || "Pending"}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Request Date:</td>
                <td style="padding: 8px 0;">${requestDate}</td>
              </tr>
            </table>
          </div>

          ${request.customerRemarks ? `
          <div style="background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Customer Remarks</h3>
            <p style="margin: 0; white-space: pre-wrap;">${request.customerRemarks}</p>
          </div>
          ` : ""}

          ${order ? `
          <div style="background-color: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Related Order Information</h3>
            <table style="width: 100%; border-collapse: collapse;">
              ${order.igmNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; width: 40%;">IGM No:</td>
                <td style="padding: 8px 0;">${order.igmNo}</td>
              </tr>
              ` : ""}
              ${order.blNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">BL No:</td>
                <td style="padding: 8px 0;">${order.blNo}</td>
              </tr>
              ` : ""}
              ${order.itemNo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Item No:</td>
                <td style="padding: 8px 0;">${order.itemNo}</td>
              </tr>
              ` : ""}
            </table>
          </div>
          ` : ""}

          <div style="background-color: #f0f9ff; border-left: 4px solid #0a85ea; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px;">
              <strong>Action Required:</strong> Please review this service request and update its status accordingly. You can access the request in your dashboard to process it.
            </p>
          </div>

          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #e0e0e0; margin-top: 30px;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              Thank you for using our platform.
            </p>
            <p style="color: #666; font-size: 12px; margin: 10px 0 0 0;">
              This is an automated email. Please do not reply.
            </p>
          </div>
        </body>
      </html>
    `;

    // Plain text version
    const textContent = `
New Service Request - Request #${request.id || "N/A"}

Dear ${merchantName},

A customer has submitted a new service request for your review.

Request Details:
- Request ID: ${request.id || "N/A"}
${request.order ? `- Order ID: ${typeof request.order === "object" ? request.order.id : request.order}` : ""}
- Service Type: EIR Copy
- Customer: ${customerName}
- Status: ${request.status || "Pending"}
- Request Date: ${requestDate}

${request.customerRemarks ? `Customer Remarks:\n${request.customerRemarks}\n` : ""}

${order ? `
Related Order Information:
${order.igmNo ? `- IGM No: ${order.igmNo}` : ""}
${order.blNo ? `- BL No: ${order.blNo}` : ""}
${order.itemNo ? `- Item No: ${order.itemNo}` : ""}
` : ""}

Action Required: Please review this service request and update its status accordingly. You can access the request in your dashboard to process it.

Thank you for using our platform.
This is an automated email. Please do not reply.
    `.trim();

    // Create email parameters
    const emailParams = new EmailParams()
      .setFrom(sender)
      .setTo(recipients)
      .setReplyTo(sender)
      .setSubject(`New Service Request - Request #${request.id || "N/A"}`)
      .setHtml(htmlContent)
      .setText(textContent);

    // Send email
    const response = await mailerSend.email.send(emailParams);
    
    console.log("Merchant service request notification email sent successfully:", response);
    return response;
  } catch (error) {
    // Log error but don't throw - we don't want email failures to break request creation
    console.error("Error sending merchant service request notification email:", error);
    return null;
  }
}

