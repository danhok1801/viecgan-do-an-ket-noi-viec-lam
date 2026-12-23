import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

/**
 * Module Dịch vụ Email ViệcGần
 * Hỗ trợ gửi email qua Gmail SMTP (App Password) và thiết kế module tách biệt,
 * dễ dàng mở rộng hoặc hoán đổi sang Resend / Brevo / SendGrid khi triển khai thực tế.
 */

let cachedTransporter = null;

function getMailConfig() {
  const host = process.env.MAIL_HOST || 'smtp.gmail.com';
  const port = Number(process.env.MAIL_PORT) || 465;
  const user = process.env.MAIL_USER || process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.MAIL_APP_PASSWORD || process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;
  const fromName = process.env.MAIL_FROM_NAME || 'ViệcGần';
  const secure = port === 465; // true nếu dùng SSL port 465

  return { host, port, secure, user, pass, fromName };
}

function getTransporter() {
  const { host, port, secure, user, pass } = getMailConfig();

  if (!user || !pass) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }

  return cachedTransporter;
}

/**
 * Gửi email mã OTP xác thực khôi phục mật khẩu (có cả HTML & Plaintext fallback)
 * Tuyệt đối không log mã OTP ra console/terminal để tuân thủ quy tắc bảo mật.
 */
export async function sendPasswordResetOtpEmail(toEmail, otp, recipientName = 'Quý khách') {
  const config = getMailConfig();
  const transporter = getTransporter();

  const fromHeader = `"${config.fromName}" <${config.user || 'no-reply@viecgan.local'}>`;
  const subject = `[ViệcGần] Mã xác thực OTP đặt lại mật khẩu: ${otp}`;

  // Bản text thuần (Plain text fallback)
  const textContent = `
Xin chào ${recipientName},

Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản gắn với email ${toEmail} trên ViệcGần.

MÃ XÁC THỰC OTP CỦA BẠN LÀ: ${otp}

Lưu ý bảo mật:
- Mã xác thực có hiệu lực trong vòng 5 phút.
- Tuyệt đối KHÔNG chia sẻ mã này cho bất kỳ ai, kể cả nhân viên ViệcGần.
- Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.

Trân trọng,
Đội ngũ ViệcGần
  `.trim();

  // Bản HTML định dạng chuẩn thương hiệu ViệcGần
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 28px 24px; text-align: center; color: white; }
        .header h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
        .header p { margin: 6px 0 0; opacity: 0.95; font-size: 14px; }
        .body { padding: 32px 28px; }
        .greeting { font-size: 16px; font-weight: 600; margin-bottom: 12px; color: #0f172a; }
        .message { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
        .otp-box { background: #f0fdf4; border: 2px dashed #16a34a; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
        .otp-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #15803d; margin-bottom: 6px; }
        .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #059669; font-family: Consolas, monospace; }
        .warning-card { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 6px; font-size: 13px; color: #92400e; margin-bottom: 20px; line-height: 1.6; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>ViệcGần</h1>
          <p>Nền tảng kết nối việc làm ngắn hạn uy tín hàng đầu</p>
        </div>
        <div class="body">
          <div class="greeting">Xin chào ${recipientName},</div>
          <div class="message">
            Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản gắn với email <strong>${toEmail}</strong> trên hệ thống <strong>ViệcGần</strong>.
            Vui lòng sử dụng mã xác thực OTP bên dưới để hoàn tất quy trình:
          </div>
          <div class="otp-box">
            <div class="otp-label">MÃ XÁC THỰC CỦA BẠN (OTP)</div>
            <div class="otp-code">${otp}</div>
          </div>
          <div class="warning-card">
            <strong>⚠️ Nguyên tắc an toàn:</strong><br>
            • Mã xác thực có hiệu lực trong vòng <strong>5 phút</strong> kể từ thời điểm gửi.<br>
            • Tuyệt đối <strong>KHÔNG</strong> chia sẻ mã này cho bất kỳ ai, kể cả nhân viên ViệcGần.<br>
            • Nếu bạn không yêu cầu mã này, hãy bỏ qua email này để bảo toàn tài khoản.
          </div>
          <p style="font-size: 13px; color: #64748b; margin-top: 24px; line-height: 1.5;">
            Trân trọng,<br>
            <strong>Ban An toàn & Bảo mật ViệcGần</strong>
          </p>
        </div>
        <div class="footer">
          Email này được gửi tự động từ hệ thống ViệcGần. Vui lòng không trả lời trực tiếp.<br>
          © 2026 ViệcGần Inc. Mọi quyền được bảo lưu.
        </div>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    // Không in mã OTP ra log để tuân thủ quy tắc bảo mật
    console.warn(`[EmailService] Biến môi trường MAIL_USER / MAIL_APP_PASSWORD chưa được thiết lập. Thư OTP tới ${toEmail} không thể chuyển phát qua SMTP.`);
    return { success: false, reason: 'smtp_not_configured' };
  }

  try {
    const info = await transporter.sendMail({
      from: fromHeader,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent
    });
    console.log(`[EmailService] Đã gửi thành công email OTP tới ${toEmail} (messageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    // Chỉ ghi log lỗi nội bộ, không lộ mã hay chi tiết nhạy cảm
    console.error(`[EmailService] Gặp lỗi khi gửi email OTP qua SMTP tới ${toEmail}:`, err.message);
    return { success: false, reason: 'smtp_error', error: err.message };
  }
}

/**
 * Gửi email thông báo "Mật khẩu của bạn vừa được thay đổi" sau khi hoàn tất đổi mật khẩu
 */
export async function sendPasswordChangedNotificationEmail(toEmail, recipientName = 'Quý khách') {
  const config = getMailConfig();
  const transporter = getTransporter();

  if (!transporter) return { success: false };

  const fromHeader = `"${config.fromName}" <${config.user || 'no-reply@viecgan.local'}>`;
  const subject = `[ViệcGần] Thông báo: Mật khẩu của bạn vừa được thay đổi thành công`;
  const timeStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  const textContent = `
Xin chào ${recipientName},

Hệ thống ViệcGần xin thông báo mật khẩu cho tài khoản ${toEmail} vừa được thay đổi thành công vào lúc ${timeStr}.

Nếu bạn là người thực hiện thay đổi này, bạn có thể an tâm bỏ qua thông báo này.
Nếu KHÔNG PHẢI bạn đổi mật khẩu, vui lòng liên hệ ngay với Bộ phận Hỗ trợ Khẩn cấp ViệcGần để khóa tài khoản tạm thời và bảo vệ quyền lợi của bạn.

Trân trọng,
Đội ngũ ViệcGần
  `.trim();

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: #0f766e; padding: 24px; text-align: center; color: white; }
        .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
        .body { padding: 28px 24px; }
        .alert-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0; font-size: 14px; color: #166534; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>ViệcGần - Thông Báo Bảo Mật</h1>
        </div>
        <div class="body">
          <p>Xin chào <strong>${recipientName}</strong>,</p>
          <div class="alert-box">
            ✅ <strong>Mật khẩu tài khoản ${toEmail}</strong> đã được thay đổi thành công vào lúc <strong>${timeStr}</strong>.
          </div>
          <p style="font-size: 14px; color: #475569; line-height: 1.6;">
            Toàn bộ các phiên đăng nhập cũ trên các thiết bị khác đã được vô hiệu hóa để bảo đảm an toàn.
          </p>
          <p style="font-size: 13px; color: #dc2626; line-height: 1.5; background: #fef2f2; padding: 12px; border-radius: 6px;">
            ⚠️ <strong>Cảnh báo:</strong> Nếu không phải bạn thực hiện thay đổi này, hãy liên hệ ngay với bộ phận Hỗ trợ ViệcGần qua mục Trợ giúp hoặc hotline hỗ trợ khẩn cấp để được khóa tài khoản ngay lập tức.
          </p>
        </div>
        <div class="footer">
          © 2026 ViệcGần Inc. Mọi quyền được bảo lưu.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: fromHeader,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent
    });
    return { success: true };
  } catch (err) {
    console.error(`[EmailService] Lỗi khi gửi thông báo đổi mật khẩu tới ${toEmail}:`, err.message);
    return { success: false };
  }
}
