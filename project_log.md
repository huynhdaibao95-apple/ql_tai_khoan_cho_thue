# Project log: Quản Lý Tài Khoản Thuê

Ghi lại các quyết định kiến trúc (ADR) và tiến độ của dự án.

**Cách dùng:** mỗi quyết định mới thêm một mục ADR với số tiếp theo. Không sửa nội dung ADR cũ; nếu thay đổi, viết ADR mới và đổi trạng thái ADR cũ thành "Thay thế bởi ADR-xxx". Việc đã làm ghi vào Nhật ký.

Trạng thái: `Đề xuất` · `Chấp nhận` · `Thay thế` · `Bỏ`

## Thông tin nhanh

| Mục | Giá trị |
| --- | --- |
| Worker | `ql-tk-cho-thue` |
| D1 | `ql_tai_khoan_cho_thue` (`ddcc2d54-3dcb-4109-a44e-cb3b2ffff2d8`, binding `DB`) |
| Cron | Mỗi giờ (`0 * * * *`) |
| Hướng dẫn chạy và deploy | [README.md](README.md) |
| Bản cũ | `APPSCRIPT/` (Google Apps Script + Google Sheet) |

## Mục lục ADR

| ADR | Quyết định | Trạng thái |
| --- | --- | --- |
| 001 | Next.js trên Cloudflare Workers qua OpenNext | Chấp nhận |
| 002 | D1 thay Google Sheet | Chấp nhận |
| 003 | Server Components và Server Actions | Chấp nhận |
| 004 | Tự quản lý đăng nhập bằng phiên lưu trong D1 | Chấp nhận |
| 005 | Cron mỗi giờ trong worker tuỳ biến | Chấp nhận |
| 006 | Email qua Resend, giữ Zalo Bot | Chấp nhận |
| 007 | Giao diện shadcn/ui theo gemini-frontend-design | Chấp nhận |
| 008 | Tìm kiếm tiếng Việt bằng cột chuẩn hoá | Chấp nhận |
| 009 | Chỉ thao tác Gia hạn ghi doanh thu gia hạn | Chấp nhận |
| 010 | Chưa mã hoá bí mật trong database | Chấp nhận, cần xem lại |
| 011 | `pnpm build` chạy OpenNext để khớp Workers Builds | Chấp nhận |

---

## ADR-001: Next.js trên Cloudflare Workers qua OpenNext

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Chuyển webapp Apps Script (Vue một file) sang Next.js chạy trên Cloudflare. Chủ dự án yêu cầu dùng OpenNext và D1.
- **Quyết định:** Next.js 16 (App Router), build bằng `@opennextjs/cloudflare`, quản lý gói bằng pnpm. Đặt ứng dụng ở thư mục gốc repo.
- **Hệ quả:**
  - Không bật `cacheComponents` của mẫu Next.js: mọi trang đều phụ thuộc phiên đăng nhập.
  - Không dùng middleware/proxy; quyền được kiểm tra trong trang và trong từng server action.
  - Worker sau nén khoảng 1,25 MB.
  - Rủi ro: gói Workers miễn phí giới hạn CPU 10 ms mỗi request. Băm mật khẩu và SSR có thể vượt (lỗi 1102), khi đó cần gói trả phí.

## ADR-002: D1 thay Google Sheet

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Bản cũ lưu trong Sheet, đọc bằng truy vấn Gviz.
- **Quyết định:** Dùng D1, viết SQL trực tiếp (không ORM), schema trong `migrations/`. Ngày lưu dạng chuỗi `yyyy-MM-dd` theo giờ Việt Nam. Ghi nhiều bảng dùng `db.batch`.
- **Phương án đã bỏ:** Tiếp tục đọc Google Sheet qua API (chậm, cần OAuth).
- **Hệ quả:** Đổi schema phải thêm file migration mới. Dữ liệu cũ chuyển bằng CSV qua `scripts/import-sheet.mjs`. Tài khoản đăng nhập cũ không chuyển được.

## ADR-003: Server Components và Server Actions

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Quyết định:** Đọc dữ liệu trong Server Components, bộ lọc và phân trang nằm trên URL. Ghi dữ liệu bằng server actions trong `src/app/actions/`. Logic nghiệp vụ ở `src/lib/server/` nhận `D1Database` làm tham số khi cần dùng chung với cron.
- **Hệ quả:** Không cần REST API riêng. Mỗi action mới bắt buộc đi qua `run()` để kiểm tra đăng nhập và quyền. Bỏ cơ chế cập nhật lạc quan của bản cũ, thay bằng trạng thái đang xử lý.

## ADR-004: Tự quản lý đăng nhập bằng phiên lưu trong D1

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Bản cũ dùng token HMAC không lưu trạng thái và tài khoản mặc định `admin/admin123`.
- **Quyết định:** Mật khẩu băm PBKDF2-SHA256 100.000 vòng (mức tối đa của Workers). Token phiên ngẫu nhiên, D1 chỉ lưu bản băm, cookie `httpOnly`. Phiên 12 giờ, hoặc 30 ngày nếu ghi nhớ. Sai 5 lần khoá 10 phút. Vai trò `admin` và `staff`. Admin tạo bằng script với mật khẩu ngẫu nhiên.
- **Phương án đã bỏ:** Mật khẩu mặc định (nguy hiểm khi app công khai); trang tự đăng ký admin lần đầu (người lạ có thể chiếm trước).
- **Hệ quả:** Thu hồi phiên được ngay. Người biết tên đăng nhập có thể cố tình làm tài khoản bị khoá tạm.

## ADR-005: Cron mỗi giờ trong worker tuỳ biến

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Giờ gửi cấu hình được trong giao diện, trong khi cron của Cloudflare khai báo cố định lúc deploy.
- **Quyết định:** `worker.ts` bọc handler của OpenNext và thêm `scheduled`. Cron chạy mỗi giờ, chỉ gửi khi trùng giờ cấu hình. Bảng `cron_runs` bảo đảm tối đa một lần mỗi ngày.
- **Hệ quả:** Đổi giờ gửi không cần deploy lại. Nếu lần gửi trong ngày thất bại, hệ thống không tự thử lại; dùng nút "Gửi báo cáo ngay".

## ADR-006: Email qua Resend, giữ Zalo Bot

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Workers không có `MailApp` của Apps Script.
- **Quyết định:** Gửi email qua API của Resend, API key nhập trong Cài đặt. Zalo Bot giữ nguyên giao thức cũ; API base bắt buộc `https`.
- **Hệ quả:** Cần tài khoản Resend và tên miền đã xác minh để gửi cho người khác chủ tài khoản. Chưa thử gửi thật.

## ADR-007: Giao diện shadcn/ui theo gemini-frontend-design

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Quyết định:** shadcn/ui (Radix) và Tailwind v4. Theo skill [gemini-frontend-design](https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design): mở thẳng vào khu làm việc, một họ font (Be Vietnam Pro), một màu nhấn xanh, chữ tối thiểu 13px. Máy tính dùng thanh bên, điện thoại dùng điều hướng dưới đáy; có web manifest để thêm vào màn hình chính.
- **Hệ quả:** Chỉ có giao diện sáng. Dùng `<select>` gốc của trình duyệt để thao tác tốt trên điện thoại. Biểu đồ doanh thu tự vẽ bằng CSS, không thêm thư viện.

## ADR-008: Tìm kiếm tiếng Việt bằng cột chuẩn hoá

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** `lower()` của SQLite chỉ xử lý chữ ASCII, và D1 giới hạn độ dài mẫu `LIKE`.
- **Quyết định:** Cột `search_text` lưu chữ thường đã bỏ dấu, tìm bằng `instr()`.
- **Hệ quả:** Gõ "duc anh" ra "Đức Ánh". Mọi đường ghi vào `accounts` phải cập nhật cột này; sửa SQL trực tiếp sẽ làm tìm kiếm lệch.

## ADR-009: Chỉ thao tác Gia hạn ghi doanh thu gia hạn

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Quyết định:** Tạo tài khoản có giá ghi một dòng doanh thu "mới" theo ngày bắt đầu. Nút Gia hạn tính hạn mới ở server và ghi dòng "gia hạn". Sửa hạn trong form không ghi doanh thu. Xoá tài khoản vẫn giữ doanh thu.
- **Hệ quả:** Thu tiền thì phải dùng nút Gia hạn. Chưa có giao diện sửa hoặc xoá giao dịch.

## ADR-010: Chưa mã hoá bí mật trong database

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận, cần xem lại
- **Bối cảnh:** Nhân viên cần sao chép mật khẩu tài khoản cho thuê; bản cũ lưu dạng chữ thường trong Sheet.
- **Quyết định:** Giữ nguyên dạng chữ thường cho mật khẩu cho thuê, Bot Token và Resend API key.
- **Hệ quả:** Ai vào được tài khoản Cloudflare đều đọc được. Hướng cải thiện: mã hoá AES-GCM với khoá đặt bằng `wrangler secret`; phải có kế hoạch sao lưu khoá.

---

## ADR-011: `pnpm build` chạy OpenNext để khớp Workers Builds

- **Ngày:** 2026-12-01 · **Trạng thái:** Chấp nhận
- **Bối cảnh:** Workers Builds chạy `pnpm run build` rồi `npx wrangler deploy`. Khi `build` chỉ là `next build`, bước deploy báo `Could not find compiled Open Next config`.
- **Quyết định:** Đặt script `build` là `opennextjs-cloudflare build`. Trong `open-next.config.ts` đặt `buildCommand: "pnpm exec next build"` để tránh gọi lặp.
- **Phương án đã bỏ:** Chỉ đổi lệnh trên dashboard (cấu hình nằm ngoài repo, dễ sai).
- **Hệ quả:** Lệnh mặc định của Cloudflare dùng được. Muốn chạy riêng Next.js thì dùng `pnpm exec next build`.

---

## Nhật ký

### 2026-12-01

- Chuyển toàn bộ tính năng từ Apps Script sang Next.js.
- Kiểm thử local trên runtime Workers: lint, typecheck, build đạt; kịch bản trình duyệt (đăng nhập, thêm/sửa/gia hạn/xoá, tìm kiếm, phân quyền, cài đặt, màn hình 390px) đạt sau khi sửa lỗi tràn ngang trang Doanh thu; cron chạy một lần mỗi ngày.
- Xác nhận kết nối D1 và đổi `database_name` thành `ql_tai_khoan_cho_thue`.
- Chạy migration `0001_init.sql` trên D1 production và tạo tài khoản `admin`.
- Build thử deploy (`--dry-run`) đạt.
- Workers Builds lỗi ở bước deploy do lệnh build mặc định; sửa theo ADR-011, đã kiểm tra build sạch ở máy.
- Nhập 16 tài khoản từ file CSV vào D1 production. Hạn = ngày đăng ký + 12 tháng. File không có dịch vụ nên 14 tài khoản để "Chưa phân loại"; không có giá nên không ghi doanh thu. Id dạng `csv-20261201-NN`.

### Việc còn lại

- [ ] Deploy lần đầu (`pnpm run deploy`)
- [ ] Đổi mật khẩu `admin`
- [x] Nhập danh sách tài khoản ban đầu
- [ ] Bổ sung dịch vụ, giá, khách hàng cho các tài khoản đã nhập
- [ ] Cấu hình và gửi thử Email, Zalo
- [ ] Tắt trigger của Apps Script cũ sau khi chuyển xong
- [ ] Commit mã nguồn vào git
- [ ] Xem lại ADR-010 (mã hoá bí mật)
