# Design System — Isomorphic Admin Dashboard (All Modules)

Tài liệu đặc tả hệ thống thiết kế (Design System) dành cho AI Agent (Cursor, Claude Code, Copilot...) để xây dựng lại toàn bộ giao diện và hệ sinh thái module theo phong cách **Isomorphic Admin Dashboard** bằng **Next.js (App Router) + TypeScript + Tailwind CSS + Recharts**.

> **Tài liệu chính thức (Official Documentation — v7.0.0):** https://isomorphic-doc.vercel.app/
> **Live Demo tham chiếu:** https://isomorphic-furyroad.vercel.app/

---

## 1. Tổng quan Kiến trúc, Tech Stack & Tính năng Nền tảng

Theo tài liệu chính thức của **Isomorphic (v7.0.0)** tại `https://isomorphic-doc.vercel.app/`, hệ thống được xây dựng trên kiến trúc hiện đại:

- **Monorepo & Build System:** Turborepo (`WorkSpaces Structure` tách biệt app và shared packages).
- **Framework:** Next.js 14+ (App Router), React, TypeScript.
- **UI & Styling:** Tailwind CSS (hỗ trợ Container Queries `@container`, CSS Variables, Light/Dark mode, Multi-color theme / Color Preset, LTR/RTL mode), kết hợp **RizzUI** và **Headless UI**.
- **Forms & Validation:** Toàn bộ form tích hợp **Zod validation** và xử lý dữ liệu phía client sẵn sàng kết nối API.
- **Data Visualization:** **Recharts** tùy biến sâu.
- **Icons:** **React Icons** + **190+ custom SVG React icons** đồng bộ (`size-4`, `size-5`, `size-6`).
- **Tích hợp mở rộng (Integrations):**
  - **Next-Auth:** Xác thực & phân quyền (hỗ trợ đa ngôn ngữ).
  - **Next-Intl:** Quốc tế hóa (Internationalization / Multilingual Support).
  - **Uploadthing:** Tải lên tệp tin.
  - **Nodemailer:** Gửi email giao dịch / mẫu email.
- **Tính năng UI cốt lõi:**
  - **06 Prebuilt Layouts** & hỗ trợ **Multi Layout**.
  - **12+ Prebuilt Dashboards** chuyên ngành.
  - **Drag & Drop** cho mục menu Sidebar và các Dashboard Widgets.
  - Hỗ trợ **Isomorphic Starter Template** và **Isomorphic Intl Starter Template**.

---

## 2. Cấu hình Hệ thống (Configurations & Theming — theo Docs)

Khi khởi tạo dự án Next.js theo chuẩn Isomorphic, AI Agent nên tổ chức các nhóm cấu hình sau (tham chiếu mục *Configurations* trên `https://isomorphic-doc.vercel.app/`):

- **Theming & Color Preset:** Dùng CSS Variables trong `globals.css` để chuyển đổi mượt giữa Light/Dark mode và nhiều bộ màu chủ đạo (Color Preset).
- **LTR / RTL Mode:** Luôn sử dụng các class logic của Tailwind (`start-0`, `end-0`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `border-e-*`, `text-start`) thay vì `left/right/ml/mr/pl/pr` để hỗ trợ đảo chiều RTL tự động.
- **Routes & Navigation:** Tập trung toàn bộ định tuyến vào `routes.ts` và cấu trúc menu Sidebar vào `navigation.ts`.
- **Site Config, Constants & Messages:** Tách cấu hình thương hiệu (`site.config.tsx`), hằng số dùng chung (`constants`) và chuỗi thông báo/validation (`messages`).

---

## 3. Design Tokens (Màu sắc, Chữ, Khoảng cách, Bo góc)

### 3.1. Typography
| Vai trò | Font Family | Cỡ chữ & Weight | Màu mặc định |
| :--- | :--- | :--- | :--- |
| Body / UI chung | `Inter, sans-serif` | `14px` (`text-sm`), `font-normal` / `font-medium` | `text-gray-700` (`#484848`) |
| Số KPI / Metric / Tên nổi bật | `Lexend Deca` (`font-lexend`) | `text-lg` → `text-3xl`, `font-semibold` | `text-gray-900` / `dark:text-gray-700` |
| Tiêu đề Section (`h3`) | `Inter` / `Lexend` | `text-lg xl:text-xl`, `font-semibold` | `text-gray-900` |
| Nhãn nhóm Sidebar (`h6`) | `Inter` | `text-xs`, `font-normal uppercase tracking-widest` | `text-gray-500` |
| Metadata / Timestamp / Subtext | `Inter` | `text-xs` hoặc `text-[13px]`, `font-normal` | `text-gray-500` |

### 3.2. Color Palette & Semantic Tokens
- **Surface & Background:**
  - Nền Sidebar: `bg-white` / `dark:bg-gray-50`
  - Nền Card chuẩn: `bg-gray-0` (`#FFFFFF`) / `dark:bg-gray-50`
  - Nền Tile / Hover / Table Header: `bg-gray-50` / `bg-gray-100`
  - Nền Topbar: `bg-gray-0/80 backdrop-blur-xl` / `dark:bg-gray-50/50`
- **Border:** `border-muted` (`#E3E3E3`), `border-gray-100`, `border-gray-300`.
- **Brand & Chart Accents:**
  - Primary Blue: `#3872FA`, `#0070F3`, `#4052F6`, `#282ECA`
  - Light Blue / Track: `#96C0FF`, `#BFDBFE`, `#D7E3FE`, `#DEEAFC`
  - Purple / Indigo: `#6B46FF`
  - Cyan / Sky: `#00D1FF`, `#00B8D9`
  - Amber / Orange (Expense / Target): `#F59E0B` / `#F7A004`
- **Status Colors:**
  - Positive / Increase / Online: `text-green`, `#00A76F` (nền nhạt `bg-[#00a76f]/10`)
  - Negative / Decrease / Alert / Badge `NEW`: `text-red`, `text-red-dark`, `bg-red-lighter`, `#EE0000`, `#FF5630`

### 3.3. Radius, Spacing & Elevation
- **Border Radius:**
  - `rounded-md` (`6px`): Nav items, buttons, pagination buttons, inputs.
  - `rounded-lg` (`8px`): Dashboard cards, table containers, promo banners, quick-access tiles.
  - `rounded-xl` (`12px`): Icon boxes (`size-12 bg-gray-100`).
  - `rounded-full`: Avatars, status dots, badges (`NEW`, notification dots).
- **Spacing chuẩn:**
  - Card padding: `p-5 lg:p-6` (card nhỏ/KPI) hoặc `p-5 lg:p-7` (card biểu đồ/widget lớn).
  - Grid gap: `gap-5` → `gap-6 2xl:gap-8`.
  - Main container padding: `px-4 pb-6 pt-2 md:px-5 lg:px-6 lg:pb-8 3xl:px-8 3xl:pt-4 4xl:px-10 4xl:pb-9`.
- **Shadow:** Tối giản (`shadow-sm`, `card-shadow`: `0 1px 0 rgba(0,0,0,0.02), 0 2px 6px rgba(0,0,0,0.05)`).

---

## 4. App Shell (Khung giao diện dùng chung cho mọi Module)

### 4.1. Sidebar Navigation (`<aside>`)
- **Kích thước:** `fixed bottom-0 start-0 z-50 h-full w-[270px] 2xl:w-72 hidden xl:block border-e-2 border-gray-100 bg-white dark:bg-gray-50`.
- **Cấu trúc bên trong:**
  1. **Sticky Logo Header** (`h-[80px]`, `px-6 py-5 2xl:px-8 2xl:pt-6`).
  2. **Scrollable Menu** (`h-[calc(100%-80px)] overflow-y-auto custom-scrollbar`).
  3. **Group Heading:** Chữ hoa giãn cách rộng (`OVERVIEW`, `APPS KIT`, `SEARCH & FILTERS`, `WIDGETS`, `FORMS`, `TABLES`, `PAGES`, `AUTHENTICATION`).
  4. **Item Active State:** `text-primary` + vạch đứng bên trái (`before:w-1 before:h-4/5 before:bg-primary before:rounded-e-md`).
  5. **Collapsible Group:** Tiêu đề có icon chevron xoay `-rotate-90` khi đóng, mở ra danh sách link con có chấm tròn `h-1 w-1 rounded-full bg-current opacity-40`.
  6. **Badge `NEW`:** `rounded-full text-xs px-2 py-0.5 border border-red bg-red-lighter text-red-dark`.

### 4.2. Topbar Header (`<header>`)
- **Kích thước:** `sticky top-0 z-[990] h-20 flex items-center bg-gray-0/80 backdrop-blur-xl card-shadow`.
- **Bên trái:** Nút Hamburger (`xl:hidden`), Mini Logo (`xl:hidden`), nút Command Search (`Search your page...` + badge phím tắt `⌘K`).
- **Bên phải:** Cụm 4 nút (`grid-cols-4 gap-2 xl:gap-4`):
  - Notification (có chấm cam `bg-orange`),
  - Messages (có chấm xanh `bg-green`),
  - Settings (icon bánh răng `animate-spin-slow` mở Drawer cấu hình theme/layout/color preset),
  - User Avatar tròn (`size-9 sm:size-10`).

---

## 5. Danh mục Components Chuẩn (theo Isomorphic Docs)

Tham chiếu mục **Components** trên `https://isomorphic-doc.vercel.app/`:

- **Cards:**
  - `Listing Card`: Thẻ hiển thị bất động sản / dịch vụ có ảnh, đánh giá, giá và vị trí.
  - `Metric Card`: Thẻ KPI linh hoạt hỗ trợ icon, số liệu `font-lexend`, sparkline/radial progress và chỉ số biến động.
  - `Product Card Minimal` & `Product Card Modern`: Thẻ sản phẩm E-Commerce tối giản và hiện đại (ảnh, giá gốc/giá sale, rating, quick actions).
  - `Review Card`: Thẻ đánh giá khách hàng (avatar, sao, nội dung, thời gian).
  - `Widget Card`: Khung card chuẩn bọc mọi widget/chart (`border border-muted bg-gray-0 rounded-lg p-5 lg:p-7`).
  - `NFT Card`: Thẻ sưu tầm số kèm tác giả, giá và đồng hồ đếm ngược.
- **Charts (Recharts):**
  - `Area Chart`, `Stacked Area Chart`, `Bar Chart`, `Custom Shape Bar Chart`, `Radar Chart`, `Radial Bar Chart`, `Custom Dot Line Chart`.
- **Forms:**
  - `Basic Form` & `Multi Step Form` (tích hợp Zod validation).
- **Maps:**
  - `Google Map` & `SVG World Map`.
- **Tables & Icons:**
  - `Table` (controlled table tối ưu mobile có pagination, filtering, sorting), `Legacy Table`, và bộ `Icons` (190+ custom SVG React icons).

---

## 6. Bản đồ Toàn bộ Modules & Cấu trúc Giao diện

Hệ thống Isomorphic được chia thành **8 nhóm module chính**:

### Nhóm 1: OVERVIEW (16 Dashboard Modules)
Bố cục chuẩn: **Hàng KPI Cards (3–4 cột) → Lưới Biểu đồ chính (12 cột: 8/4 hoặc 6/6) → Bảng dữ liệu / Danh sách chi tiết**.

1. **File Manager (`/`)**: 4 KPI Cards có Radial Progress Ring (`Total Images`, `Total Videos`, `Total Documents`, `Total Musics`), Stacked Bar Chart (`Total Storage used`), Donut Chart (`Used Storage`), `Quick Access`, `Recent Files`, `Activity` Area Chart, bảng `All Files` + Pagination, cột phải `Recent Activities` Timeline, `Members` và banner `Upgrade Storage`.
2. **Executive (`/executive`)**: 4 KPI Cards có Sparkline (`Total ARR`, `Total Sales`, `Total Costs`, `Total Order`), `Revenue vs Expense`, `Forecast`, `Total Profit/Loss` Composed Chart, `MRR Report`, `Social Followers`, `Website Analytics`, `Biggest deal this month`, `Sales By Category`, `Monthly Sales Growth`, `Operating Cash Flow`, `New ARR by Sign Up`, `Active Users` (SVG World Map), và bảng `Recent Customers`.
3. **CRM (`/crm`)**: 4 KPI Cards (`Total/New/Repeated/Premium Customers`), `Customer Growth Summary`, `Sales Analytics`, `Customer Area by Platforms`, `Sales Performance`, `Revenue Growth`, `Rating Analytics`, bảng `Customer list`, `Customer by Countries`, `Report Analytics`.
4. **Store Analytics (`/store-analytics`)** `[NEW]`: Hiệu suất cửa hàng, tỷ lệ chuyển đổi, đơn hàng theo kênh, doanh thu và top sản phẩm.
5. **Các Dashboard chuyên ngành khác:** `Appointment` (`/appointment`), `Project` (`/project`), `Affiliate`, `Bidding` (`/bidding`) `[NEW]`, `Social Media` (`/social-media`), `Job Board` (`/job-board`), `Financial` (`/financial`), `Logistics` (`/logistics`), `E-Commerce` (`/ecommerce`), `Analytics` (`/analytics`), `Support` (`/support`), `Podcast` (`/podcast`) `[NEW]`.

### Nhóm 2: APPS KIT
- **E-Commerce (`/ecommerce/*`)**: Products (List, Details, Create, Edit), Categories (List, Create, Edit), Orders (List, Details, Create, Edit), Reviews, Shop, Cart, Checkout & Payment.
- **Support (`/support/*`)**: Inbox, Snippets, Templates.
- **Invoice (`/invoice/*`)**: List, Details, Create, Edit, và **Invoice Builder (`/invoice/builder`)**.
- **Logistics (`/logistics/*`)**: Shipment List, Details, Create, Edit, Customer Profile, Tracking.
- **Standalone Apps:** `Job Feeds` (`/job-board/feed`), `Appointment List` (`/appointment/list`), `File Manager` (`/file-manager` — List/Grid), `Event Calendar` (`/event-calendar`), `Roles & Permissions` (`/roles-permissions`), `Point of Sale` (`/point-of-sale`), `Image Viewer` (`/image-viewer`).

### Nhóm 3: SEARCH & FILTERS
- **Real Estate (`/search/real-estate`)**, **Flight Booking (`/search/flight`)**, **NFT (`/search/nft`)** — thanh lọc/sidebar filter + lưới card + bản đồ/phân trang.

### Nhóm 4: WIDGETS
- **Cards (`/widgets/cards`)**, **Icons (`/widgets/icons`)**, **Charts (`/widgets/charts`)**, **Maps (`/widgets/maps`)**, **Email Templates (`/email-templates`)**.

### Nhóm 5: FORMS
- **Account Settings / Notification Preference / Personal Information (`/forms/profile-settings/*`)**, **Newsletter (`/forms/newsletter`)**, **Multi Step (`/multi-step`, `/multi-step-2`)**, **Payment Checkout (`/ecommerce/checkout`)**.

### Nhóm 6: TABLES (9 biến thể)
- `Basic`, `Collapsible`, `Enhanced`, `Sticky Header`, `Pagination`, `Search`, `Resizable`, `Pinning` (`sticky-left`/`sticky-right`), `Drag & Drop` (`/tables/dnd`).

### Nhóm 7: PAGES
- `Profile` (`/profile`), `Welcome` (`/welcome`), `Coming Soon` (`/coming-soon`), `Access Denied` (`/access-denied`), `Not Found` (`/not-found`), `Maintenance` (`/maintenance`), `Blank` (`/blank`).

### Nhóm 8: AUTHENTICATION
- Mỗi luồng gồm **5 biến thể** (`Modern`, `Vintage`, `Trendy`, `Elegant`, `Classic`): `Sign Up` (`/auth/sign-up-1..5`), `Sign In` (`/auth/sign-in-1..5`), `Forgot Password` (`/auth/forgot-password-1..5`), `OTP Pages` (`/auth/otp-1..5`).

---

## 7. Cấu trúc Thư mục Next.js Khuyến nghị cho AI Agent

```text
src/
├── app/
│   ├── (dashboard)/                 # Nhóm route dùng chung App Shell (Sidebar + Topbar)
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # File Manager (Default)
│   │   ├── executive/page.tsx
│   │   ├── crm/page.tsx
│   │   ├── store-analytics/page.tsx
│   │   ├── ecommerce/...
│   │   ├── invoice/...
│   │   ├── tables/...
│   │   └── forms/...
│   ├── (auth)/                      # Nhóm route không dùng Sidebar/Topbar
│   │   ├── sign-in/page.tsx
│   │   ├── sign-up/page.tsx
│   │   └── otp/page.tsx
│   └── globals.css                  # CSS variables cho Light/Dark & Color Presets
├── components/
│   ├── layout/                      # Sidebar.tsx, Topbar.tsx, NavItem.tsx, NavCollapse.tsx
│   ├── ui/                          # WidgetCard.tsx, MetricCard.tsx, DataTable.tsx, Pagination.tsx
│   ├── charts/                      # StackedBarChart.tsx, DonutChart.tsx, AreaChart.tsx, RadarChart.tsx
│   └── widgets/                     # TimelineFeed.tsx, MembersList.tsx, PromoBanner.tsx
├── config/
│   ├── routes.ts                    # Khai báo toàn bộ đường dẫn
│   ├── navigation.ts                # Cấu hình 8 nhóm menu Sidebar
│   ├── site.config.tsx              # Cấu hình tiêu đề, logo, metadata
│   └── color-presets.ts             # Bảng màu chủ đề (Color Presets)
└── data/                            # Dữ liệu mock sạch cho từng module
```

---

## 8. Quy tắc Triển khai Bắt buộc cho AI Agent

1. **Giữ nhất quán bề mặt (Surface Consistency):** Mọi widget trên dashboard đều bọc trong `WidgetCard` (`rounded-lg border border-muted bg-gray-0 p-5 lg:p-7 dark:bg-gray-50`).
2. **Phân cấp chữ rõ ràng:** Dùng `font-lexend font-semibold` cho mọi con số KPI và tiêu đề metric; dùng `Inter` cho văn bản thường và bảng biểu.
3. **Biểu đồ chuẩn Recharts:** Luôn bọc trong `ResponsiveContainer`, dùng lưới ngang nét đứt (`strokeDasharray="8 10"`), ẩn lưới dọc, và đặt trong container `overflow-x-auto` với `min-w-[600px]` hoặc `min-w-[700px]` cho biểu đồ nhiều cột để không vỡ trên mobile.
4. **Không copy asset chết:** Không giữ các đường dẫn `/_next/image?...` hay `/_next/static/media/...` từ bản build gốc; thay bằng icon SVG inline/Lucide/React Icons và ảnh placeholder hợp lệ.
5. **Tham chiếu tài liệu chính thức:** Khi cần mở rộng layout, color preset, đa ngôn ngữ (`next-intl`), xác thực (`next-auth`) hoặc form validation (`zod`), bám sát cấu trúc tại `https://isomorphic-doc.vercel.app/`.

---

## 9. Kỷ luật Thị giác, Copy & Checklist Kiểm duyệt (Tích hợp từ `gemini-frontend-design`)

Khi triển khai giao diện theo chuẩn Isomorphic ở các mục trên, AI Agent bắt buộc tuân thủ thêm các nguyên tắc sau để đảm bảo giao diện sạch, sắc nét và không mang "mùi AI":

### 9.1. Bố cục & Phân cấp hiển thị
- **Vào thẳng không gian làm việc:** Các trang dashboard, bảng dữ liệu, form nghiệp vụ mở trực tiếp vào KPI, biểu đồ hoặc bảng — không chèn hero banner quảng cáo ở đầu trang.
- **Không lồng card trong card:** Nhóm nội dung phụ bên trong `WidgetCard` bằng khoảng trắng, đường kẻ `1px` (`border-muted`) hoặc nền nhạt (`bg-gray-50`) thay vì bọc thêm viền card thứ hai.
- **Typography kỷ luật:** Chỉ dùng tối đa 2 họ font (`Inter` + `Lexend Deca`). Mọi con số KPI, tiền tệ, phần trăm và cột số trong bảng bắt buộc dùng `tabular-nums` (không thêm font monospace thứ 3). Giữ kích thước chữ đồng nhất cho đoạn văn/danh sách và tránh chữ `< 13px` ở vùng nhìn thấy đầu tiên.

### 9.2. Loại bỏ chi tiết thừa & Chuẩn hóa Copy
- **Hạn chế badge/chip trang trí:** Chỉ dùng badge cho trạng thái nghiệp vụ thực sự (trong bảng dữ liệu, trạng thái hệ thống hoặc đánh dấu mục mới trên Sidebar). Không gắn eyebrow/kicker ALL CAPS hay chip trang trí vô nghĩa lên đầu tiêu đề và thẻ.
- **Không nhồi nút bấm:** Mỗi section/card chỉ có tối đa 1 nút hành động chính (Primary CTA). Với bộ lọc, chế độ xem hoặc tùy chọn, ưu tiên dùng segmented toggle, tabs, switch hoặc `<select>`.
- **Câu chữ trực diện:** Không đánh số trang trí (`01`, `02`), không gắn nhãn giả `"LIVE"`/`"SCROLL"`, tránh câu chữ sáo rỗng và tránh dùng dấu gạch ngang dài (`—`) trong copy giao diện.

### 9.3. Chuyển động & Kiểm thử trước khi bàn giao
- **Motion có kiểm soát:** Không dùng `transition-all` (`transition: all`). Chỉ animate thuộc tính cụ thể (`transform`, `opacity`, `background-color`, `border-color`) trong khoảng `140ms–240ms` với `ease-out`, và tôn trọng `@media (prefers-reduced-motion: reduce)`.
- **Checklist tự rà soát:**
  - [ ] Đúng chuẩn `WidgetCard`, `Inter` + `Lexend Deca` (`tabular-nums`), hỗ trợ tốt Light/Dark mode và class logic LTR/RTL (`start-*`, `end-*`, `ms-*`, `me-*`).
  - [ ] Không còn đường dẫn asset chết (`/_next/image`, `/_next/static/...`) hay URL ảnh đoán bừa.
  - [ ] Biểu đồ Recharts và bảng nhiều cột có `overflow-x-auto`, không gây tràn ngang.
  - [ ] Kiểm tra hiển thị thực tế trên cả **Desktop** (đầu trang và khi cuộn) lẫn **Mobile (`390x844`)**, đảm bảo không đè chữ, không vỡ topbar/sidebar.