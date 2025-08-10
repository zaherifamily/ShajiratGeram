# شجیرات گرام — Backend

## پیش‌نیازها
- Node.js 18+
- MongoDB (یا استفاده از docker-compose)

## نصب

```bash
cd server
npm install
cp .env.example .env
# مقداردهی به .env (خصوصاً JWT_SECRET و MONGODB_URI)
npm run dev
```

## API مهم
- `POST /api/auth/register`  { username, password }
- `POST /api/auth/login`     { username, password } -> returns { token }
- `GET  /api/users`          Authorization: Bearer <token>
- `GET  /api/messages/:userId` Authorization: Bearer <token>

## WebSocket
- اتصال Socket.IO با اطلاعات احراز هویت: در کلاینت هنگام connect، مقدار `{ auth: { token } }` را ارسال کن.
- رخداد ارسال پیام: `private_message` با payload `{ to, content }`.
- رخداد دریافت پیام: `private_message` حاوی سند پیام ذخیره‌شده.

