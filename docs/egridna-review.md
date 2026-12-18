# Egridna – Ghi chú đánh giá website

Mỗi khu vực được đánh giá rồi ghi lại quyết định ở đây; phần sửa làm sau.
Trạng thái: `[ ]` chưa làm · `[x]` đã làm.

---

## 1. Thanh trên cùng (Navbar) — đánh giá 2026-12-17

Code: `frontend/components/Navbar.tsx`

### Quyết định

- [x] **Giữ nút ⚡ Thêm nhanh** trên thanh trên cùng làm lối tạo mới chính.
- [x] **Nút "+" ở chân sidebar** (`frontend/components/Sidebar/SidebarFooter.tsx`, menu
      Inbox/Task/Project/Note/Area/Tag) → sau này đổi thành nút **trò chuyện với AI**, để AI
      thao tác giúp. Lưu ý khi đổi: phím tắt tạo mới (`useKeyboardShortcuts` trong cùng
      file) và lối tạo Area/Tag (⚡ không có hai loại này) cần chỗ khác.
      → 2026-12-17: đã thay bằng nút ✨ mở khung chat (`frontend/components/AI/AIChatPanel.tsx`)
      ghi "Sắp có". Phím tắt tạo mới vẫn chạy; Area tạo ở trang Areas, Tag ở trang Tags.
- [ ] **Chat AI thật**: cho khung chat gọi AI (API key ở Cài đặt → AI Assistant) và để AI
      tạo/sửa task, dự án, ghi chú. Việc riêng, làm sau.
- [x] **Thông báo 🔔**: bỏ các loại không dùng khi chỉ một người dùng:
      `share_invitation`, `task_assigned`, thông báo bình luận, và loại liên quan
      chia sẻ/thành viên/nhóm (backend: `modules/shares`, `modules/members`,
      `modules/comments`, `modules/tasks/operations/assignment.js`,
      `services/groupSharing.js`, `services/assignmentCleanup.js`).
      Giữ: nhắc hạn task, hết hoãn, nhắc thói quen, dự án đến hạn, và mọi thứ
      về xu/phần thưởng.
      → 2026-12-17: `backend/modules/notifications/egridnaHidden.js` — vẫn ghi vào DB
      (để code chia sẻ/giao việc chạy như cũ) nhưng không hiện ở chuông, không gửi
      email/Telegram/push/Apprise/webhook; ẩn dòng "Bình luận & nhắc tên" trong Cài đặt
      → Thông báo và 4 sự kiện webhook tương ứng.
- [x] **Sao lưu & Khôi phục**: bỏ khỏi menu ảnh đại diện, chuyển thành một tab
      trong Cài đặt hồ sơ (`/profile`). Đường dẫn `/backup` cũ nên chuyển hướng
      sang tab mới. → 2026-12-17: tab "Sao lưu & Khôi phục" trong Cài đặt,
      `/backup` chuyển về `/profile?section=backup`, bỏ khỏi menu ảnh đại diện.
- [x] **Giới thiệu (About)**: để nguyên.
- [x] **Ô số xu 🪙 và mục Phần thưởng trên sidebar**: để nguyên dù cùng dẫn tới `/rewards`.
- [x] **Tìm kiếm, Admin, Cài đặt hồ sơ, Đăng xuất, nút khách**: để nguyên.
- [x] **Pomodoro**: đang tắt mặc định, để nguyên.
- [x] **Focus**: 2026-12-17 đã tạo 5 Area trên egridna.vercel.app (Công việc,
      Học tập, Sức khỏe, Sở thích, Đời sống) và 4 dự án: Gym, Thể dục (Sức khỏe);
      Cờ vua, Piano (Sở thích).
      Lưu ý: Focus **không** lọc Habits, Calendar, Kanban, Eisenhower, Inbox.

---

## 2. Sidebar: các trang dùng hằng ngày — đã quyết 2026-12-18

Code: `frontend/components/Sidebar/SidebarNav.tsx`, `Sidebar/SidebarBookmarks.tsx`

- [x] Giữ nguyên: Inbox, Today, Upcoming, All Tasks, Rewards. Calendar để tắt như hiện tại.
- [x] **Ẩn hẳn Roadmap**: bỏ khỏi sidebar, bảng ứng dụng và Cài đặt → Sidebar; `/roadmap` vào
  `HIDDEN_PATHS` (`frontend/constants/egridnaHidden.ts`). Trùng tab Timeline của trang Area.
- [x] **Đổi tên hiển thị 2 tag hệ thống**: `someday` → "Mục tiêu xa", `today` → "Mục tiêu gần".
  Lưu ý khi sửa:
  - Tag hệ thống bị chặn đổi tên (`systemTagCannotBeRenamed`), và logic dựa vào **tên** `someday`
    (`backend/modules/tasks/queries/metrics-queries.js`, `frontend/components/Kanban/KanbanBoard.tsx`,
    `frontend/components/Projects.tsx`). Nên **giữ tên gốc trong DB**, chỉ đổi **nhãn hiển thị**
    (map tên → khóa dịch) ở mọi chỗ hiện tên tag: sidebar Yêu thích, trang Tags, TagHero/TagRow,
    ô nhập tag, chip tag trên task.
  - "Mục tiêu xa" giữ tác dụng cũ của `someday`: task không hiện ở Today, quá hạn, gợi ý.
    "Mục tiêu gần" vẫn chỉ là nhãn.
  - Gõ `#someday`/`#today` khi ghi nhanh vẫn dùng tên gốc.
  - Đã làm: `frontend/utils/tagLabel.ts` (khóa dịch `tags.systemLabel.*`), dùng ở mọi chỗ hiện tên
    tag; ô chọn tag tìm được theo cả nhãn mới.
- [x] Không ghim thêm dự án vào Yêu thích: trùng với mục Projects ngay bên dưới.

## 3. Các mục tổ chức — đang đánh giá

- [x] **Tags** (quyết 2026-12-18): chỉ chia việc theo Project, không dùng tag tự đặt.
  Ẩn mục Tags khỏi sidebar (section `tags` trong `DEFAULT_SECTION_ORDER`). Giữ 2 tag hệ thống
  "Mục tiêu gần/xa" ở Yêu thích. Giữ ô chọn tag trên task (cần để gắn 2 tag này) và trang
  `/tags` (không ẩn route, chỉ bỏ khỏi sidebar).
  Đã làm: `HIDDEN_SIDEBAR_SECTIONS = ['people', 'tags']` dùng cho sidebar, thanh thu gọn và
  Cài đặt → Sidebar. Ô Tags vẫn còn trong bảng ứng dụng (nút lưới ở chân sidebar).
- Còn lại chưa đánh giá: Projects, Areas, Goals, Notes, Habits, …
## 4. Bảng, thống kê và mẫu — chưa đánh giá
## 5. Xu và Phần thưởng — chưa đánh giá
## 6. Cài đặt Hồ sơ — chưa đánh giá
## 7. Khu vực Admin — chưa đánh giá
## 8. Những trang đang ẩn — chưa đánh giá
