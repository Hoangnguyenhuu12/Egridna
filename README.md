<div align="center">
  <img src="public/wide-logo-dark.png" alt="Egridna" width="400">
</div>

# Egridna

**Egridna** là ứng dụng quản lý công việc cá nhân, tự lưu trữ, có xu và phần thưởng: bạn lên kế hoạch việc và thói quen, nhận xu khi hoàn thành, rồi dùng xu đổi lấy phần thưởng do chính mình đặt.

*Egridna is a personal, self-hosted task manager that rewards you: plan tasks and habits, earn coins when you finish them, and spend them on rewards you set for yourself.*

Tác giả: **Huu Hoang**. Egridna được xây dựng trên [tududi](https://github.com/chrisvel/tududi) của Chris Veleris (giấy phép MIT).

## Tính năng

- **Công việc theo tầng**: Khu vực → Mục tiêu → Dự án → Công việc → Việc con, cùng thẻ, ghi chú và hộp thư đến để ghi nhanh.
- **Hôm nay và Sắp tới**: lên kế hoạch trong ngày, việc lặp lại, hạn chót và "hoãn đến".
- **Thói quen**: theo dõi chuỗi ngày, số lần, lịch riêng cho từng thói quen.
- **Xu và phần thưởng** (phần riêng của Egridna): xong việc thì được xu, tự tạo phần thưởng và đổi xu lấy chúng.
- **Dùng thử không cần tài khoản**: khách được một tài khoản tạm có sẵn việc mẫu, tự xoá sau 24 giờ không dùng; muốn giữ dữ liệu thì thêm email và mật khẩu.
- **Viền ảnh đại diện theo trạng thái**: đỏ là khách, vàng là chưa xác minh email, xanh là đã xác minh.
- **Cá nhân hoá giao diện**: chế độ sáng/tối, ảnh nền Unsplash theo 4 chủ đề hoặc tối đa 5 ảnh của riêng bạn.
- **Tiếng Việt và tiếng Anh**, đổi nhanh bằng nút VI/EN cạnh nút sáng/tối.
- Cài như ứng dụng (PWA), xuất/nhập Excel, đồng bộ lịch CalDAV, Telegram và thông báo.

## Chạy trên máy

Cần **Node.js** (bản LTS mới), **Docker** (để chạy PostgreSQL) và **Git**.

```bash
git clone https://github.com/Hoangnguyenhuu12/Egridna.git
cd Egridna
npm install
docker compose -f docker-compose.dev.yml up -d db
```

Tạo file `backend/.env` với địa chỉ cơ sở dữ liệu, ví dụ:

```
DATABASE_URL=postgres://tududi:tududi@localhost:5432/tududi_dev
```

Rồi khởi tạo cơ sở dữ liệu, tạo tài khoản và chạy:

```bash
npm run db:init
npm run user:create
npm start
```

Mở http://localhost:8080 (giao diện) — API chạy ở cổng 3002.

### Lưu ý trên Windows

Một số lệnh npm viết theo cú pháp Linux nên không chạy trong PowerShell/cmd:

- `npm run db:migrate`: thay bằng `cd backend`, `$env:NODE_ENV='development'`, `node scripts/db-migrate.js`.
- `npm run lint`: gọi thẳng `npx eslint "frontend/**/*.{js,jsx,ts,tsx}"` và `cd backend; npx eslint .`.

## Cấu trúc mã

- `frontend/`: React 18 + TypeScript, Tailwind CSS.
- `backend/`: Express + Sequelize trên PostgreSQL, chia theo module trong `backend/modules/`.
- Mọi phần riêng của Egridna đều có chú thích `Egridna:`; tìm bằng `grep -rn "Egridna:"`.
- Tài liệu kỹ thuật chi tiết (của tududi gốc) nằm trong `docs/`, hướng dẫn cho người và AI đọc mã nằm trong `CLAUDE.md`.

## Phông chữ và hình ảnh

- Chữ: [Inter](https://fonts.google.com/specimen/Inter) cho toàn bộ giao diện, [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) cho đoạn mã, [Archivo Black](https://fonts.google.com/specimen/Archivo+Black) cho chữ "Egridna" trong logo. Tất cả là Google Fonts (giấy phép SIL OFL), lưu sẵn trong `public/fonts` nên không gọi tới máy chủ Google.
- Ảnh nền: từ [Unsplash](https://unsplash.com), ghi tên tác giả ngay trên trang khi dùng.

## Giấy phép

MIT. Xem [LICENSE](LICENSE): giữ nguyên ghi công của nhóm phát triển tududi cùng phần thay đổi của Huu Hoang.
