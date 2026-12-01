# Quản Lý Tài Khoản Thuê

Next.js 16 + shadcn/ui, chạy trên Cloudflare Workers (OpenNext) với database D1. Mã Apps Script cũ nằm trong `APPSCRIPT/` để đối chiếu.

## Triển khai lần đầu

```bash
pnpm install
pnpm exec wrangler login

# 1. Xem tên và các bảng đang có trong database trước khi tạo bảng
pnpm exec wrangler d1 list
pnpm exec wrangler d1 execute DB --remote --command "SELECT name FROM sqlite_master WHERE type='table'"
```

Nếu database đã có bảng `accounts`, `users`, `config`, `logs` hoặc `revenue`, hãy dừng lại và kiểm tra: migration sẽ không ghi đè được các bảng này.

```bash
# 2. Tạo bảng
pnpm db:migrate:remote

# 3. Tạo tài khoản quản trị (mật khẩu ngẫu nhiên, in ra màn hình một lần)
pnpm admin:remote

# 4. Build và deploy
pnpm run deploy
```

## Chuyển dữ liệu từ Google Sheet

1. Mở từng sheet `Accounts`, `Revenue`, `Config`, chọn Tệp > Tải xuống > CSV. Đặt tên `Accounts.csv`, `Revenue.csv`, `Config.csv` trong một thư mục nằm ngoài dự án.
2. Chạy:

```bash
node scripts/import-sheet.mjs /duong-dan/thu-muc-csv import.sql
pnpm exec wrangler d1 execute DB --remote --file=import.sql
rm import.sql
```

File CSV và `import.sql` chứa mật khẩu khách hàng, xoá sau khi nhập xong. Nếu sheet chưa có cột `id`, chỉ nhập một lần (mỗi lần chạy lại script sẽ sinh id mới).

Người dùng đăng nhập không chuyển được, tạo lại trong Cài đặt > Người dùng.

## Chạy ở máy

```bash
pnpm db:migrate:local
pnpm admin:local
pnpm dev        # http://localhost:3000
pnpm preview    # chạy bản build trên runtime Workers
```

## Thông báo

- Cron chạy mỗi giờ, gửi báo cáo đúng "giờ gửi" (giờ Việt Nam) đặt trong Cài đặt, tối đa một lần mỗi ngày.
- Email gửi qua [Resend](https://resend.com): cần API key. Muốn gửi tới địa chỉ khác email chủ tài khoản Resend thì phải xác minh tên miền.
- Zalo: dùng Bot Token và Chat ID như bản cũ.

## Bảo mật

- Mật khẩu đăng nhập được băm PBKDF2, phiên lưu trong D1, cookie `httpOnly`. Sai 5 lần thì khoá 10 phút.
- Mật khẩu tài khoản cho thuê, Bot Token và API key lưu **không mã hoá** trong D1 (giống bản Google Sheet). Giới hạn người có quyền vào tài khoản Cloudflare.

## Lệnh khác

| Lệnh | Tác dụng |
| --- | --- |
| `pnpm lint`, `pnpm typecheck` | Kiểm tra mã |
| `pnpm cf-typegen` | Sinh lại kiểu sau khi sửa `wrangler.jsonc` |
| `pnpm exec wrangler tail` | Xem log trên Cloudflare |
