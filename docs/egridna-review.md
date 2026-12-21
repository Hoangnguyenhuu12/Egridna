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
- [x] **Chat AI thật**: cho khung chat gọi AI (API key ở Cài đặt → AI Assistant) và để AI
      tạo/sửa task, dự án, ghi chú. Việc riêng, làm sau.
      → 2026-12-21: xong (`backend/modules/ai-chat`). Dùng Gemini; AI tạo, sửa, đánh dấu xong ngay (vẫn được xu), xoá phải bấm nút xác nhận. Chủ trang tự thêm `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` trên Vercel.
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

## 3. Các mục tổ chức — đã quyết 2026-12-19

- [x] **Tags** (quyết 2026-12-18): chỉ chia việc theo Project, không dùng tag tự đặt.
  Ẩn mục Tags khỏi sidebar (section `tags` trong `DEFAULT_SECTION_ORDER`). Giữ 2 tag hệ thống
  "Mục tiêu gần/xa" ở Yêu thích. Giữ ô chọn tag trên task (cần để gắn 2 tag này) và trang
  `/tags` (không ẩn route, chỉ bỏ khỏi sidebar).
  Đã làm: `HIDDEN_SIDEBAR_SECTIONS = ['people', 'tags']` dùng cho sidebar, thanh thu gọn và
  Cài đặt → Sidebar. Ô Tags vẫn còn trong bảng ứng dụng (nút lưới ở chân sidebar).
- [x] **Projects**: giữ trang. Ẩn nút Chia sẻ, cột Thành viên, bộ lọc "Được chia sẻ"
  (`frontend/components/Projects.tsx`, `Project/ProjectHero.tsx`, `Project/ProjectItem.tsx`).
  Đã làm: cờ `HIDE_SHARING` trong `frontend/constants/egridnaHidden.ts`, dùng chung cho Areas và Goals.
- [x] **Areas**: giữ trang, ẩn chia sẻ (`Area/AreaDetails.tsx`, `Area/AreaHero.tsx`).
- [x] **Goals**: giữ trang, ẩn chia sẻ (`Goal/GoalDetails.tsx`, `Goal/GoalHero.tsx`).
  Đổi nhãn thời hạn "Mùa" → "Quý" (khóa dịch `goals.horizon.season`; giá trị `season` trong DB giữ nguyên).
- [x] **Đổi lại nhãn 2 tag hệ thống** để khỏi nhầm với Goals (thay quyết định ở mục 2):
  `today` → "Việc gần", `someday` → "Để sau". Chỉ đổi nhãn `tags.systemLabel.*`, tên gốc giữ nguyên.
- [x] **Notes**: giữ nguyên, kể cả link chia sẻ công khai.
- [x] **Habits**: giữ, đưa lên ngay dưới Yêu thích (`DEFAULT_SECTION_ORDER` trong
  `frontend/utils/sidebarLayout.ts`). Lưu ý: ai đã lưu thứ tự sidebar riêng thì giữ thứ tự cũ.
- [x] **Chuyển Gym, Thể dục, Cờ vua, Piano từ dự án sang thói quen** trên egridna.vercel.app
  (dữ liệu, không phải code). Lịch: Gym 3 buổi/tuần, Thể dục mỗi ngày, Piano 3 buổi/tuần,
  Cờ vua 2 buổi/tuần; thêm thói quen "Xem lại buổi tối" mỗi ngày, nhắc 21:00.
  Trước khi làm: xem dự án có task nào không.
  → 2026-12-21: xong trên trang thật (thêm từ Gợi ý: Gym, Exercise, Piano, Chess, Evening review 21:00); 4 dự án cũ đã xoá.
- [x] **Thưởng xu khi xong dự án / đạt mục tiêu** (hiện chỉ task và thói quen có xu,
  `backend/modules/rewards/coins.js`).
  Đã làm: dự án 50 xu, mục tiêu 200 xu (mục 5 đổi còn 10 và 30); mở lại thì trừ lại. Dự án/mục tiêu xong từ trước không được cộng bù.
- [x] **Nhắc buổi tối**: lượt chạy hằng ngày của Vercel (`vercel.json`) dời từ 14:00 sang 21:00 giờ Việt Nam,
  gói miễn phí có thể trễ tới một tiếng. Chỉ thói quen nhắc lúc 21:00 chắc được gửi khi không mở app.

## 4. Bảng, thống kê và mẫu — đã quyết 2026-12-19

- [x] **Kanban**: giữ nguyên.
- [x] **Eisenhower** (`frontend/components/Eisenhower/EisenhowerMatrix.tsx`): việc quá hạn, đến hạn hôm nay
  hoặc ngày mai tự tính là khẩn cấp; tag `urgent` vẫn dùng được cho việc không có hạn. Ô "Ủy quyền" → "Làm nhanh",
  "Loại bỏ" → "Để sau". Kéo việc sắp đến hạn sang cột không khẩn cấp thì báo phải dời hạn trước.
- [x] **Trợ lý năng suất**: ẩn (`/insights/productivity`, `/insights/daily-brief` trong `HIDDEN_PATHS`). Giữ Báo cáo.
- [x] **Mẫu**: giữ mẫu của mình, ẩn Marketplace (`HIDE_MARKETPLACE`).

## 5. Xu và Phần thưởng — đã quyết 2026-12-19

- [x] **Hoàn tác khi đổi thưởng**: nút Hoàn tác ngay sau khi đổi và trong Lịch sử, trong vòng 24 giờ, mỗi lần đổi
  hoàn được một lần (`POST /api/coins/:uid/refund`, cột `refund_of_id`). Hoàn xu không làm tăng cấp.
- [x] **Phần thưởng đích**: nút cờ trên thẻ phần thưởng, mỗi lúc một cái (`rewards.is_target`); trang Hôm nay hiện
  "còn thiếu X xu".
- [x] **Lịch sử** ghi thêm lý do (Xong dự án, Thưởng chuỗi ngày...).
- [x] **Thang xu 1–5** (chủ trang quyết 2026-12-19, thay mức 5/10/20): việc đơn giản 1, vừa 2–3, khó 5; mỗi task
  hoặc lần điểm danh tối đa 5. Dự án 10, mục tiêu 30; thưởng chuỗi 3/7/14/30/60/100/365 lần → 1/3/5/10/15/20/50;
  lên cấp sau mỗi 25 × cấp xu. Xu đã kiếm theo mức cũ giữ nguyên (`backend/modules/rewards/coins.js`).
- [x] **Giá thưởng**: giải trí nhanh 3–5, ăn uống 10–40, giải trí dài 60–100, mua sắm 200, món lớn 500. Xem phim 80 xu,
  khoảng 1 tuần làm đủ thói quen (93 xu/tuần).
- [x] **Gợi ý sẵn** ở trang Phần thưởng: 15 thói quen, 3 việc làm một lần, 11 phần thưởng; bỏ chọn, sửa tên, sửa xu trước khi
  thêm (`frontend/constants/egridnaSuggestions.ts`, `Rewards/SuggestionsPanel.tsx`). Lịch theo khảo sát: thứ 4 và 7 đi học,
  thứ 3 và 6 làm bài, chuẩn bị bài. Số xu mỗi lần điểm danh chỉnh được trong cài đặt thói quen.
- [x] **Khảo sát khi tạo tài khoản** (20/12/2026) ở trang `/welcome`: 3 câu chạm (quan tâm gì, rảnh lúc nào, thích tự thưởng gì),
  rồi một trang gợi ý chọn sẵn thói quen, việc đầu tiên và phần thưởng. Không lưu câu trả lời. Danh sách ở
  `frontend/constants/welcomeSurvey.ts`. Làm lại được từ trang Giới thiệu.
- [ ] Xem lại mức xu sau khoảng 2 tuần dùng (khoảng 2027-01-02).

## 6. Cài đặt Hồ sơ — đã quyết 2026-12-19

- [x] Gom tab thành 4 nhóm: Cá nhân, Giao diện, Nhắc nhở và lịch, Dữ liệu (`Profile/ProfileSettings.tsx`, `tabs/TabsNav.tsx`).
- [x] Ẩn CalDAV (`HIDDEN_SETTINGS_TABS`): đồng bộ nền không chạy trên Vercel. Giữ tab Lịch.
- [x] Ẩn Apprise và Webhook trong Thông báo (`HIDE_ADVANCED_NOTIFICATIONS`).
- [ ] **Bật nhắc thói quen qua thông báo đẩy** trên điện thoại (chủ trang tự làm): Cài đặt → Thông báo.

## 7. Khu vực Admin — đã quyết 2026-12-19

- [x] Giữ Người dùng và Góp ý; bỏ "danh sách chờ" và tên môi trường khỏi dòng đầu trang.
- [x] Đăng ký trên trang thật giữ đóng.
- [ ] **Bật xác thực 2 bước** cho tài khoản admin (chủ trang tự làm): Cài đặt → Bảo mật.

## 8. Những trang đang ẩn — đã quyết 2026-12-19

- [x] Cứ để ẩn, không xóa code: dễ bật lại và dễ cập nhật theo Tududi.

## Lỗi sửa kèm 2026-12-19

- [x] GitHub CI đỏ: lỗi định dạng trong `backend/tests/integration/project-sharing.test.js`.
- [x] Trình duyệt đặt ngôn ngữ dạng "en-US" thì trang tìm thư mục dịch không có (`frontend/i18n.ts`).

## 9. Rà lại cho người lười — 2026-12-19, đã sửa

Định hướng: web cho người lười, mở ra là biết làm gì, sửa nhanh, không bị ngợp. Không phải công cụ lập kế hoạch chi tiết.

Đã làm:
- [x] Icon phần thưởng, xu và chuỗi ngày dùng Twemoji (`frontend/constants/rewardIcons.ts`, file trong `public/twemoji`), thay bộ icon Google. Giấy phép CC-BY 4.0 nên phải giữ dòng ghi nguồn ở trang Giới thiệu.
- [x] Icon trên toàn web cũng là Twemoji. `webpack.config.js` thay `@heroicons/react/24/outline` và `/solid` bằng `Shared/Icons/twemojiOutline.tsx` và `twemojiSolid.tsx`; muốn đổi hình nào thì sửa ở hai file đó. Mũi tên, dấu cộng, nút đóng, nút "...", lọc, phát/dừng vẫn là nét viền. Dấu tích, ngôi sao, nút thích: tắt là nét viền, bật là hình màu.
- [x] Nút Đổi cùng màu với nút chính; chưa đủ xu thì chỉ còn viền.
- [x] Tên gợi ý sẵn đổi theo ngôn ngữ (`backend/modules/rewards/renameSuggestions.js`); tên tự đặt giữ nguyên.

Đã gọn lại (code cũ chỉ ẩn, không xóa):
- [x] **Hôm nay** mở ra là danh sách để tích luôn (thói quen và việc của hôm nay); ẩn phần lên kế hoạch theo giờ.
- [x] **Việc trễ**: gom thành một dòng nhẹ nhàng ("3 việc còn lại từ hôm trước"), bấm để chuyển sang hôm nay hoặc bỏ; không tô đỏ.
- [x] **Thói quen** chỉ hiện ở Hôm nay và trang Thói quen; bỏ khỏi Tất cả Công việc và Sắp tới.
- [x] **Form công việc**: chỉ tên, ngày hạn, số xu, dự án; ô khác sau nút "Thêm tùy chọn". Bỏ "Giao cho". Trang dự án gọn tương tự.
- [x] **Trang thói quen**: chuỗi ngày và lịch tháng; cài đặt chỉ còn ngày lặp, giờ nhắc, số xu, phần khác trong "Thêm tùy chọn".
- [x] **Sidebar**: ẩn Thống kê/Báo cáo, Chế độ xem, Mẫu. Giữ Bảng, Mục tiêu, Khu vực.
- [x] **Cài đặt**: 3 tab chính (Chung, Giao diện, Thông báo); "Nâng cao" đóng sẵn còn 5 mục: Bảo mật, Dữ liệu của bạn, Kết nối, Phím tắt, Trang và thanh bên. Link cũ tới từng tab vẫn mở đúng chỗ (`TAB_MOVED_TO`).
- [x] **Người dùng khác**: các phần trên ẩn sẵn, tự bật lại được trong Cài đặt.
- [x] **Phần thưởng** (mình đề xuất thêm): gom cờ, sửa, xóa vào nút "..."; đoạn giải thích xu thu vào dòng "Làm sao để có xu?" đóng sẵn.

Ở đâu trong code:
- Hôm nay: `DailyPlan/TodayList.tsx`. Trang theo giờ cũ bật lại ở Cài đặt > Nâng cao > Trang và thanh bên (`features.planning_enabled`, mặc định tắt).
- Việc trễ: "Bỏ" chuyển việc sang đã hủy, không xóa; việc lặp lại chỉ bỏ qua lần đó. Có nút Hoàn tác.
- "Thêm tùy chọn": `Shared/MoreOptions.tsx`, có số đếm khi bên trong đã điền gì đó.
- Danh sách việc không có thói quen: `/api/tasks?exclude_habits=true`.
- Mục ẩn sẵn ở sidebar: `OFF_BY_DEFAULT_SECTIONS` trong `frontend/constants/egridnaHidden.ts`; bật ở Cài đặt > Nâng cao > Trang và thanh bên.

## 10. Trải nghiệm kiểu Duolingo (19/12/2026)

Chốt: học trải nghiệm của Duolingo, không dùng hình của họ. Giữ xu, hình Twemoji, linh vật là con nhím trong logo. Cửa hàng không bán áo hay màu giao diện.

Đợt 1, trang Hôm nay:
- [x] **Việc tiếp theo** (`DailyPlan/NextUpCard.tsx`, thứ tự chọn ở `nextUp.ts`): thói quen của buổi này, rồi công việc, rồi thói quen khác. "Việc khác" để dành việc đó ra sau.
- [x] **Mục tiêu ngày** (`Rewards/DailyGoal.tsx`): đủ 3 việc thì mở hộp quà 5 xu, mỗi ngày một lần. Một thói quen chỉ tính một lần mỗi ngày. Số 3 và 5 nằm ở `DAILY_GOAL`, `DAILY_GIFT_COINS` trong `backend/modules/rewards/coins.js`; mở quà qua `POST /api/coins/gift`.
- [x] **Thưởng mở app** (quyết 2026-12-21): mỗi ngày mở app lần đầu +1 xu; mở liên tiếp đến ngày thứ 7 và thứ 14 +3 xu, đến ngày thứ 30 +5 xu; lỡ một ngày thì tính lại từ ngày 1. Không tính là "hoạt động" cho chuỗi ngày. Số nằm ở `LOGIN_DAY_COINS`, `LOGIN_BONUSES` trong `backend/modules/rewards/coins.js`; ô xu trên thanh trên gọi `POST /api/coins/visit` khi mở app.
- [x] **Màn hình chúc mừng** (`Rewards/DailyGiftDialog.tsx`): tự hiện khi vừa đủ mục tiêu.
- [x] Thanh xu và cấp độ chuyển xuống cuối trang; bỏ dòng "x/13 đã xong".
- [x] Logo một màu nâu, giống nhau ở cả nền sáng và tối.

Một kiểu chung cho toàn web (như nút "Xong"):
- [x] Mọi nút, card, ô nhập lấy kiểu từ `frontend/styles/chunky.css`: dày, bo tròn, có viền đáy, bấm thì lún xuống. Muốn đổi kiểu thì sửa một file này.
- [x] Nút chính và công tắc đang bật màu xanh lá, nút xóa màu đỏ, nút phụ màu nền có viền. Danh sách việc là một card chung, không phải mỗi dòng một card.
- [x] Trang đang mở ở thanh bên có nền và viền xanh lá.
- Nút cần giữ phẳng: thêm `data-flat`.

Nhím tên **Spike**, vẽ phẳng 2D (`Shared/Hedgehog.tsx`, nét và màu trong `Shared/hedgehogShape.ts`; thay bản 3D ngày 2026-12-19):
- [x] Chỉ có cái đầu: gai nâu hai lớp gần màu nhau, mặt thon xuống cằm, mắt to, có mũi, không có miệng. Là nhân vật riêng, không chép của Sega hay Duolingo.
- [x] Chuyển động bằng CSS (`spike-*` trong `styles/tailwind.css`), đứng yên khi máy bật "giảm chuyển động". Không còn dùng `three`.
- [x] Logo, favicon và icon ứng dụng vẽ từ chính `hedgehogShape.ts`: sửa xong chạy `node scripts/make-logo-svg.js` rồi `node scripts/make-favicons.js`. Favicon có bản ít gai, mặt to hơn.
- [x] Rê chuột vào thì nhím cuộn thành quả cầu gai, bỏ ra thì ló mặt lại. Mắt, mũi, kính màu nâu đậm hơn rìa gai một chút (`INK`).
- [x] Không còn thẻ tên dưới nhím; thay bằng một bóng bầu dục nằm sau cằm, sáng hơn nền ở giao diện tối. Tên Spike chỉ còn ở mục giới thiệu trong trang About.

Trạng thái của việc (2026-12-19):
- [x] Danh sách việc và trang chi tiết chỉ còn một nút tròn, bấm là xong, bấm lại là mở lại (`Shared/Tick.tsx`, `Task/TaskStatusControl.tsx`). Không còn menu 6 trạng thái.
- [x] Planned, In progress, Waiting, Cancelled vẫn đổi được trong bảng sửa việc, phần "Thêm tùy chọn". Việc nào đã đặt thì hiện nhãn nhỏ cạnh nút.

Biểu cảm của nhím (6 trạng thái):
- `idle` thở, chớp mắt: chưa xong việc nào, trang trống, đăng nhập.
- `working` đeo kính: đã xong một phần mục tiêu.
- `done` nhảy một cái, khoe xu: đủ mục tiêu, nhận xu, đổi thưởng, xong hết việc trong ngày.
- `limit` giật mình, đổ mồ hôi: không tải được Hôm nay, trang 404.
- `sleepy` ngủ: đã mở quà hôm nay.
- `thinking` nhìn lên, ba chấm nhấp nháy: đã làm, chưa dùng (để dành cho chat AI).
- Màu: gai `#ad5f27` và `#98501e`, mặt `#f7b56c`, mắt mũi `#3b2418`.

Bảng màu và chữ (theo nhím và Twemoji, trong `tailwind.config.js`):
- [x] Một màu nhấn duy nhất: xanh lá `#77b255`, viền đáy `#5c913b`. Đỏ `#dd2e44` và vàng `#ffcc4d` cũng lấy từ Twemoji.
- [x] Không đen tuyền, không trắng tinh: nền tối `#1b1b1d`, card tối `#262628` (đen xám, không ngả xanh), nền sáng `#f5f8fa`, card sáng `#fdfefe`.
- [x] Toàn web dùng chữ Nunito. Logo là chữ "egridna" viết thường, màu nâu của gai (nâu sáng hơn trên nền tối).
- [x] Mọi card, menu, hộp thoại: nền phẳng, viền 2px, đáy dày, không bóng mờ.

Đợt 2, chuỗi ngày chung và khiên (19/12/2026):
- [x] Ngày nào xong ít nhất 1 việc hoặc thói quen thì tính vào chuỗi. Hôm nay chưa làm gì thì ngọn lửa xám, chuỗi chưa mất.
- [x] Lỡ một ngày thì tự dùng 1 khiên để giữ chuỗi (ngày đó không cộng thêm). Cứ 7 ngày được tặng 1 khiên, hoặc mua 10 xu ở trang Phần thưởng; giữ tối đa 2. Mua sau khi đã mất chuỗi thì không cứu lại được.
- [x] Hôm nay chỉ hiện chuỗi chung; chuỗi từng thói quen xem ở trang Thói quen, xu thưởng theo mốc giữ nguyên.
- Code: luật và các con số ở `backend/modules/rewards/streak.js`; mua qua `POST /api/coins/shield`; hiện ở `Rewards/StreakBadge.tsx` và `Rewards/ShieldCard.tsx`. Chuỗi được tính lại từ lịch sử mỗi lần xem, không có bảng riêng.
- Chạy test backend trên máy này: database ở cổng 5433, nên đặt `DATABASE_URL` theo `backend/.env` nhưng đổi tên database thành `tududi_test`.

Đợt 3, cửa hàng hai kệ (19/12/2026), ở `Rewards/Rewards.tsx`:
- [x] Kệ "Phần thưởng của bạn" là thưởng thật tự đặt; kệ "Giữ chuỗi" bán khiên.
- [x] "Làm sao để có xu?" chuyển xuống dưới hai kệ, trên Lịch sử.

## Chấm điểm theo bộ tiêu chí impeccable (20/12/2026)

35/40, mức "Tốt", sát mức "Xuất sắc" (36). Các lần trước: 27, khoảng 32, 31. Một người chấm, cũng là người sửa,
không chạy công cụ quét `impeccable detect`, nên coi là ước lượng.

| # | Tiêu chí | Điểm | Còn vướng |
|---|---|---|---|
| 1 | Thấy được trạng thái | 4 | |
| 2 | Giống đời thật | 4 | |
| 3 | Người dùng làm chủ | 3 | Xoá việc thì hỏi lại, chưa có Hoàn tác |
| 4 | Nhất quán | 3 | Trang Ghi chú có thêm dòng đường dẫn, tên trang thấp hơn |
| 5 | Ngăn lỗi | 3 | Chưa thử các trường hợp hiếm |
| 6 | Nhận ra thay vì nhớ | 4 | |
| 7 | Linh hoạt | 4 | |
| 8 | Gọn, đẹp | 3 | Ảnh nền gỗ nhiều vân; trang Hồ sơ còn dày |
| 9 | Báo lỗi dễ hiểu | 4 | |
| 10 | Trợ giúp | 3 | Chưa có hướng dẫn cho người mới |

Sau lần chấm này (chưa chấm lại) đã làm thêm: nút Hoàn tác khi xoá việc (tiêu chí 3), hướng dẫn cho người mới ở `/welcome`
(tiêu chí 10), trang Hồ sơ gọn lại (tiêu chí 8).

Đã sửa đủ 8 lỗi lần trước: ngày theo ngôn ngữ đang dùng; nhãn "Quá hạn"; bảng sửa việc còn 3 nút có chữ và "Thêm";
tương phản chữ và nút từ 4,5:1 ở các màu đã đo; mục Yêu thích giữ chỗ; ô tick luôn bên trái (thẻ Thói quen vẫn bên phải);
điện thoại chừa chỗ cho nút "Thêm"; thẻ Thói quen chỉ còn tên, mức và chuỗi.
Sửa thêm: nền sáng làm mất màu chữ của nhãn; mất mạng giờ có báo rõ ở Việc, Hôm nay, Thói quen.

## Đổi ngôn ngữ (2026-12-20)

- Chỉ đổi ngôn ngữ qua `frontend/utils/switchLanguage.ts`: nạp bản dịch và lưu trước, rồi đổi cả trang một lượt, không tải lại trang.
- Tên có sẵn (thói quen, việc, phần thưởng) đổi tại chỗ bằng `useReadyMadeNames`; tên mới phải thêm vào `backend/modules/rewards/suggestionNames.json`.
- `translationKeys.test.ts` báo lỗi khi một chữ trong app chưa có tiếng Việt.

## Đầu trang giống nhau (2026-12-20)

- Mẫu là trang Phần thưởng: tên trang bên trái, nút bên phải (hàng cao `min-h-11`, cách `mb-6`), thẻ đầu tiên ngay bên dưới.
- Trang về một thứ (thẻ, mục tiêu, khu vực, dự án, chế độ xem, thói quen) dùng `Shared/DetailHeader.tsx`; đường quay lại là `BackChip` trong thẻ.
- `Breadcrumbs` chỉ còn ở trang không có hàng tên riêng (ghi chú đang mở, việc, người, nhóm).

## Lúc đang tải (2026-12-20)

- Cả trang đang tải thì dùng `Shared/LoadingScreen.tsx` (con nhím cuộn tròn lăn sang phải), không tự viết chữ "Đang tải" riêng.

Mẫu dự án có sẵn (20/12/2026):
- [x] Trang Mẫu có 5 mẫu dùng ngay: đi tour, đi chơi cuối tuần, ôn thi, dọn nhà, sinh nhật. Chọn mẫu, chọn ngày là xong. Danh sách ở `frontend/constants/starterTemplates.ts`, chữ ở `templates.starters` trong file dịch, máy chủ ở `backend/modules/templates/starter.js`.
- [x] Việc có giờ thì hạn là giờ bắt đầu, vì danh sách hiện giờ của hạn.
- [x] Mẫu tự lưu nằm chung bảng với dự án thật, nên danh sách, tìm kiếm và nhắc hạn đều phải bỏ mẫu ra: `ownershipOrPermissionWhere` đã làm sẵn, truy vấn riêng thì thêm `notTemplateTaskWhere` (cùng ở `backend/services/permissionsService.js`).

## Lịch (20/12/2026)

- Lịch bật sẵn cho tài khoản mới; tài khoản cũ bật trong Hồ sơ → Tính năng.
- Mở ra là tuần (điện thoại: ngày). Việc có giờ nằm đúng giờ và dài theo thời lượng ước tính (chưa có thì 1 tiếng); việc chỉ có ngày nằm ở hàng "Cả ngày".
- Kéo để đổi giờ hoặc ngày (bước 15 phút), kéo mép dưới để đổi độ dài, kéo lên hàng "Cả ngày" để bỏ giờ, Esc để thôi. Điện thoại: giữ một chút rồi kéo. Chế độ tháng: đổi ngày, giữ nguyên giờ.
- Bấm chỗ trống để thêm việc; nếu các việc hôm đó cùng một dự án thì dự án ấy được chọn sẵn.
- Code: `frontend/components/Calendar/` (`CalendarTimeGrid`, `calendarEvents`), `frontend/hooks/usePointerDrag.ts`.

## Trang Dự án gọn lại (20/12/2026)

- Đầu trang chỉ còn: nút ⋮ (Hiện tất cả dự án, Dự án đã xong), Từ mẫu, Dự án mới.
- Đã bỏ: ô tìm riêng (dùng ô tìm trên cùng), đổi kiểu xem, sắp xếp (kéo thẻ để xếp), bánh răng, lọc trạng thái, lọc khu vực, nút nhập file (vẫn có trong Hồ sơ → Nhập/Xuất).
- Mở từ một khu vực thì hiện tên khu vực đó, bấm để bỏ.
- Trang chào mừng: chọn ít nhất 3 thói quen, không giới hạn.

## Icon dự án (20/12/2026)

- Dự án không còn ảnh bìa, thay bằng icon Twemoji. Chưa chọn thì icon tự lấy theo tên (tên có "Trung Quốc" ra cờ Trung Quốc), không đoán được thì là thư mục.
- Bấm icon ở trang dự án để đổi. Danh sách hình và từ khoá ở `frontend/constants/projectIcons.ts`; thêm hình thì thêm cả SVG vào `public/twemoji`.
- Cột `projects.icon` để trống nghĩa là tự chọn. Cột `image_url` vẫn giữ dữ liệu cũ nhưng không hiện nữa.
- Hàng nút dưới thanh bên chia cột đều nhau, nên kéo rộng hẹp vẫn cách đều; khung trang chừa 1px bên trái để viền không bị thanh bên che.

Ô chọn, giờ và ngày (21/12/2026):
- [x] Mọi `<select>` gốc dùng `Shared/Select.tsx` (viết y như `<select>`, có `<select>` ẩn phía sau cho form và test). Giờ dùng `Shared/TimeInput.tsx`, ngày dùng `Shared/DatePicker.tsx`. Danh sách mở ra nằm trên `<body>` qua `Shared/useAnchoredPanel.ts`. Code mới không dùng `<select>`, `type="time"`, `type="date"` gốc nữa.
- [x] Ô nhập số dùng `Shared/NumberInput.tsx` (nút − và +); mũi tên gốc của trình duyệt đã ẩn trong `tailwind.css`.
- [x] Đăng nhập bằng email hoặc tên đăng nhập (2026-12-21). Đăng ký cần tên đăng nhập (3–20 chữ và số, bắt đầu bằng chữ), email không bắt buộc. Không có email thì vào dùng ngay, quên mật khẩu phải nhờ admin. Chi tiết ở `docs/08-user-management.md`.
