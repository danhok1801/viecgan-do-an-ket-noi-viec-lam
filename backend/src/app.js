import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Trang chào mừng API thân thiện
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>ViệcGần API Gateway</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f7faf9; color: #13211f; padding: 40px 20px; text-align: center; }
    .card { background: #fff; border: 1px solid #e2ebe8; border-radius: 16px; padding: 36px; max-width: 560px; margin: 30px auto; box-shadow: 0 12px 35px rgba(18,48,44,.08); }
    h1 { color: #0f766e; margin-top: 0; }
    .pill { display: inline-block; background: #e6f4f1; color: #0f766e; font-weight: 700; padding: 6px 14px; border-radius: 20px; font-size: 13px; margin-bottom: 16px; }
    a.btn { display: inline-block; background: #0f766e; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; margin-top: 15px; }
    a.btn:hover { background: #115e59; }
    .status-link { font-size: 13px; color: #64748b; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="pill">🟢 Backend API Đang Hoạt Động</div>
    <h1>ViệcGần RESTful API</h1>
    <p>Máy chủ dịch vụ backend đang kết nối cơ sở dữ liệu và xử lý các yêu cầu nghiệp vụ.</p>
    <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}" class="btn">Mở Giao Diện Website (Port 5173)</a>
    <div class="status-link">Kiểm tra kết nối hệ thống: <a href="/api/health" style="color:#0f766e">/api/health</a></div>
  </div>
</body>
</html>`);
});

// Gắn toàn bộ router API vào prefix /api
app.use('/api', apiRouter);

// Middleware xử lý lỗi tập trung (Error Handling)
app.use((err, req, res, next) => {
  console.error('[LỖI MÁY CHỦ]:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Đã có lỗi bất ngờ xảy ra trên máy chủ. Vui lòng thử lại sau.'
  });
});

export default app;
