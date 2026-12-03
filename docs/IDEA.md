# English Board Game — Tài liệu yêu cầu

> Trạng thái: **v1.0 — đã chốt, sẵn sàng code.**
> Lịch sử: v0.1 câu hỏi vòng 1 → v0.2 câu hỏi vòng 2 → v1.0 chốt toàn bộ.

---

## 1. Bối cảnh

Số hóa board game học từ vựng của ego4u lên web, chơi chung trên **1 thiết bị** (chuyền tay / chiếu lên màn hình).
Đối tượng: học sinh, người lớn. Thiết bị chính: laptop / màn chiếu, vẫn dùng được trên điện thoại / tablet.
Giao diện tiếng Việt, nội dung bài tập tiếng Anh.

---

## 2. Luồng màn hình

```
[Trang chủ] → [Tạo ván] → [Bàn cờ] ⇄ [Popup bài tập] → [Chiến thắng]
```

- Ván đang chơi **không được lưu**: chỉ nằm trong bộ nhớ của trang, tải lại trang hoặc đóng tab là mất ván. Trong lúc chưa tải lại, về trang chủ vẫn có nút "Quay lại ván đang chơi".
- Danh sách người chơi và cấu hình lần trước vẫn được nhớ (`localStorage`) để tạo ván sau nhanh hơn.

---

## 3. Màn hình Tạo ván

### 3.1 Danh sách người chơi

- Danh sách động: mỗi dòng gồm ô nhập tên + chọn màu + nút xoá. Nút "Thêm người chơi" thêm 1 dòng.
- Mặc định có **4** dòng. Tối thiểu **2**, tối đa **10** người.
- Tên: bắt buộc, tối đa **20 ký tự**, **không trùng** nhau (so sánh không phân biệt hoa thường, bỏ khoảng trắng hai đầu).
- Màu: bảng **10 màu** cố định. Mỗi người được gán sẵn một màu khác nhau và có thể đổi. Màu đã có người dùng thì không chọn được.
- Bấm "Bắt đầu" → **xáo trộn ngẫu nhiên 1 lần** để ra thứ tự lượt, giữ nguyên cho cả ván và hiển thị cho mọi người thấy.

### 3.2 Cấu hình ván

| Tuỳ chọn | Giá trị | Mặc định |
|---|---|---|
| Số ô bàn cờ | 30 – 60 | 30 |
| Trả lời sai | Đứng yên / Lùi theo số bước (không lùi quá START) | Đứng yên |
| Giới hạn thời gian | Bật/tắt, 60 giây; 10 giây cuối kêu tíc tắc mỗi giây; hết giờ = sai | Bật |
| Âm thanh | Bật/tắt (đổi được cả khi đang chơi) | Bật |
| Trình độ | "Tất cả" hoặc chọn 1 / nhiều trong A1–C2 | Tất cả |

**Trình độ:** chỉ rút câu trong các trình độ đã chọn. Luật độ khó theo chuỗi đôi (mục 6) vẫn áp dụng trong phạm vi đó: khoảng trình độ cần rút không có trong lựa chọn thì lấy trình độ đã chọn gần nhất. Màn tạo ván hiện số câu khớp với cả chủ đề lẫn trình độ; tổ hợp không có câu nào thì báo lỗi và không cho bắt đầu.


**Chủ đề:** một danh sách chung (giao tiếp lẫn ngữ pháp), không chia nhóm theo tài liệu nguồn.
- "Ngẫu nhiên" (mặc định) → rút từ mọi chủ đề.
- Chọn 1 hoặc nhiều chủ đề → chỉ rút trong các chủ đề đó, độ khó vẫn theo xúc xắc.
- Mỗi chủ đề hiện số câu hỏi đang có; chủ đề chưa có câu thì chưa chọn được.

---

## 4. Bàn cờ & di chuyển

- Bàn cờ dạng **xoắn ốc** theo chiều kim đồng hồ: START ở góc trên trái, đi dần vào trong, FINISH nằm phía giữa. Giữa các vòng luôn có một hàng/cột trống để dễ nhận ra đường đi. Vị trí `0` = START, vị trí `N` = FINISH.
- Nhiều quân được đứng cùng 1 ô (xếp cạnh nhau), không đá nhau.
- **Xúc xắc:**
  - Bình thường tung **2 xúc xắc**, số bước = tổng.
  - Còn cách FINISH **≤ 6 ô** → chỉ tung **1 xúc xắc**.
  - Ra đôi **không** được tung thêm.
- **Về đích phải đúng số**: tung ra số bước vượt quá FINISH → hiện thông báo "Cần đúng K bước để về đích", quân không đi, không hiện bài tập, hết lượt.
- Animation: xúc xắc lăn, quân đi từng ô, pháo hoa khi thắng.

### 4.1 Ô đặc biệt

| Ô | Hiệu ứng |
|---|---|
| ⏩ | Tiến thêm 2 ô |
| ⏪ | Lùi 2 ô (không lùi quá START) |
| ⛔ | Mất lượt kế tiếp |
| 🔁 | Được thêm 1 lượt ngay |

- Vị trí đặt ngẫu nhiên mỗi ván, chiếm khoảng 20% số ô, không nằm sát START/FINISH.
- Chỉ kích hoạt khi quân **dừng** trên ô đó (bất kể do trả lời đúng hay do bị lùi).
- Hiệu ứng không gây hiệu ứng nối tiếp: bị đẩy sang một ô đặc biệt khác thì không tính tiếp.
- ⏩ mà vượt FINISH → bỏ qua hiệu ứng.

---

## 5. Một lượt chơi

```
Đến lượt người chơi X
  → Nếu X đang bị ⛔ mất lượt: bỏ qua lượt này (gỡ trạng thái), chuyển người kế tiếp
  → Bấm "Tung xúc xắc" (2 hoặc 1 xúc xắc, xem mục 4) → N bước
  → Nếu vị trí + N > FINISH: thông báo → hết lượt
  → Cập nhật chuỗi đôi → xác định trình độ → rút 1 bài tập
  → Trả lời (có đồng hồ 60s nếu bật)
      ├─ Đúng → đi N ô → hiệu ứng ô đặc biệt (nếu có)
      │          → Đến đúng FINISH → X thắng → kết thúc ván
      └─ Sai  → đứng yên (hoặc lùi N ô nếu bật chế độ lùi), hiện đáp án đúng
  → Chuyển lượt (trừ khi vừa dừng ở ô 🔁)
```

### 5.1 Popup thông báo

Hiện sau khi quân đi xong, lần lượt từng cái:

| Khi nào | Nội dung |
|---|---|
| Đến lượt người chơi (kể cả lúc mở ván, lượt thêm do 🔁) | **Không dùng popup** mà là thông báo ở góc trên bên phải, tự tắt sau 5 giây: tên + màu người chơi, những người vừa bị bỏ lượt ⛔ |
| Dừng ở ô đặc biệt | Biểu tượng + hiệu ứng của ô |
| Tung ra đôi | Số lần đôi liên tiếp + trình độ câu hỏi sắp nhận. Đồng hồ trả lời chỉ bắt đầu chạy khi đóng popup này |

Tên người chơi luôn in đậm ở mọi chỗ hiển thị.

### 5.2 Bỏ lượt

| Lúc bấm | Kết quả |
|---|---|
| Trước khi tung (thanh bên hoặc popup "Đến lượt") | Chuyển sang người kế tiếp; không tính đúng/sai, giữ nguyên chuỗi đôi |
| Đang làm bài | Tính như trả lời sai: đứng yên (hoặc lùi), mất chuỗi đôi |

### 5.3 Phím tắt

- **Enter** = hành động chính: bắt đầu ván (ở ô nhập tên), tung xúc xắc, nộp bài, Tiếp tục / OK / Làm bài.
- **Esc** = đóng popup: ô đặc biệt, chuỗi đôi, kết quả, vượt đích.

### 5.4 Âm thanh

Chuông "ding-dong" khi đến lượt một người chơi (kêu cùng thông báo đến lượt, mỗi lượt một lần), xúc xắc lăn, quân đi từng ô, trả lời đúng (2 nốt đi lên), trả lời sai, ô đặc biệt, chiến thắng, và tíc tắc mỗi giây trong 10 giây cuối của đồng hồ trả lời. Tắt/bật được ở màn tạo ván và trong lúc chơi.
- Lúc mọi người đang xác nhận Đúng/Sai thì Enter không làm gì, tránh bấm nhầm.
- Mọi thứ bấm được đều hiện con trỏ hình bàn tay.

---

## 6. Độ khó theo xúc xắc (chuỗi đôi)

Mỗi người chơi có một bộ đếm chuỗi đôi, tính qua **các lượt của chính người đó**. Ví dụ: lượt 1 ra 1-1, lượt 2 ra 5-5, lượt 3 ra 2-2 → chuỗi 3.

| Chuỗi đôi sau khi tung | Trình độ câu hỏi |
|---|---|
| 0 (không ra đôi) | A1 – A2 |
| 1 | B1 – B2 |
| 2 | B2 – C1 |
| ≥ 3 | C1 – C2 |

**Quy tắc bộ đếm:**

| Tình huống | Bộ đếm |
|---|---|
| Ra đôi | +1 |
| Ra không phải đôi (kể cả lượt tung 1 xúc xắc) | về 0 |
| Trả lời sai (kể cả hết giờ) | về 0 |
| Lượt bị thông báo vượt đích | giữ nguyên |
| Lượt bị bỏ do ô ⛔ | giữ nguyên |

---

## 7. Bài tập

### 7.1 Các dạng bài và cách chấm

| # | Dạng | Cách chấm |
|---|---|---|
| 1 | Dịch Anh → Việt (tự gõ) | Người chơi xác nhận |
| 2 | Dịch Việt → Anh (tự gõ) | Người chơi xác nhận |
| 3 | Trắc nghiệm 4 đáp án | Máy tự chấm |
| 4 | Điền từ vào chỗ trống | Máy tự chấm (không phân biệt hoa thường, bỏ khoảng trắng thừa) |
| 5 | Sắp xếp từ thành câu | Máy tự chấm |
| 6 | Nghe rồi chọn / gõ | Có lựa chọn: máy chấm. Tự gõ: người chơi xác nhận |
| 7 | Nhìn hình đoán từ | Người chơi xác nhận |
| 8 | Viết lại câu / ghép câu | Người chơi xác nhận |

- Điền từ có thể có nhiều chỗ trống: người chơi gõ các đáp án theo thứ tự, cách nhau bởi dấu `/`.

- **Người chơi xác nhận**: sau khi nộp, hiện câu trả lời cạnh đáp án tham khảo, rồi bấm "Đúng" hoặc "Sai".
- Dạng nghe dùng giọng đọc có sẵn của trình duyệt (Web Speech API), có nút nghe lại.
- Dạng nhìn hình bản đầu dùng emoji.

### 7.2 Rút câu hỏi

- Rút ngẫu nhiên theo trình độ (mục 6) và chủ đề đã chọn, **không lặp lại** trong một ván cho tới khi dùng hết câu phù hợp.
- Không có câu đúng trình độ → lấy câu ở trình độ gần nhất.
- **Thứ tự đáp án trắc nghiệm và các từ của bài sắp xếp được xáo ngẫu nhiên mỗi lần câu hỏi hiện ra**, để người chơi không nhớ vị trí.
- Ngân hàng câu hỏi: một file `data/questions.json` (977 câu). Chưa làm trang quản trị câu hỏi.
  - `q-602` … `q-977`: nhập từ `docs/questions/De luyen Tieng Anh A1-C2.xlsx` (380 câu, bỏ 4 câu trùng đề với câu đã có). Ánh xạ dạng bài: Chọn đáp án / Chọn từ khác loại / Tìm lỗi sai → trắc nghiệm; Điền từ / Chia động từ → điền từ; Viết lại câu / Ghép câu → viết lại câu. Giữ nguyên level, chủ đề, đáp án và giải thích trong file.
  - Tài liệu đưa vào `docs/questions/` chỉ là **nguồn tham khảo để soạn câu hỏi**. Câu hỏi không lưu và không hiển thị nguồn tài liệu.
  - Câu hỏi được **tự soạn** theo từng điểm ngữ pháp của tài liệu (khoảng 4 câu cho mỗi điểm), dùng tên riêng/địa danh/bối cảnh Việt Nam; không chép nguyên văn hay sửa nhẹ bài tập gốc vì tài liệu có bản quyền. File PDF nằm trong `.gitignore`.

---

## 8. Kết thúc ván

- Có người về đích là **kết thúc luôn**.
- Đồng hồ **thời gian cả ván** (mm:ss, quá 1 giờ thì h:mm:ss) hiện ở thanh bên khi chơi, tính từ lúc bấm "Bắt đầu" và dừng khi có người về đích. Đồng hồ vẫn chạy khi tạm sang trang khác rồi quay lại.
- Màn hình chiến thắng: tên người thắng, tổng thời gian ván, thống kê từng người (số câu đúng/sai, vị trí cuối, chuỗi đôi dài nhất).
- Nút "Chơi lại" (giữ danh sách người chơi và cấu hình, xáo lại thứ tự lượt) và "Về trang chủ".
- Không lưu lịch sử, không có tài khoản người dùng.

---

## 9. Ngoài phạm vi bản đầu

- Chơi online nhiều thiết bị.
- Ngân hàng câu hỏi lớn, trang quản trị câu hỏi.
- AI chấm điểm.
- Tài khoản, lịch sử, bảng xếp hạng.

---

## 10. Hướng kỹ thuật

- Stack: **Next.js 16 + React 19 + TypeScript + antd 5.29.3** (component giao diện) **+ Tailwind CSS 4** (bố cục, bàn cờ, xúc xắc). Chạy hoàn toàn phía client, không cần backend.
- antd đi kèm `@ant-design/v5-patch-for-react-19` (bắt buộc cho React 19) và một registry tự viết ở `components/AntdRegistry.tsx` để chèn style khi render phía server. Không dùng `@ant-design/nextjs-registry`, `<App>` và `<Spin>` của antd vì chúng gọi `Math.random()` / `Date.now()` lúc render, mà Next.js (bật `cacheComponents`) chặn khi prerender.
- Style antd được bọc trong `@layer antd`, xếp thứ tự `theme, base, antd, components, utilities` (khai báo đầu `app/globals.css`) để class Tailwind đặt trên component antd (như `mt-2`, `pl-10`) không bị style antd đè.
- Popup dùng antd `Modal` render tại chỗ (`getContainer={false}`) để ẩn theo trang khi Next.js giữ trang cũ ở trạng thái ẩn.
- Logic game (lượt, xúc xắc, di chuyển, ô đặc biệt, chuỗi đôi, rút câu, thắng) viết thành module thuần, tách khỏi UI, có unit test. Hàm ngẫu nhiên truyền từ ngoài vào để test được.
- Cấu trúc câu hỏi: đề bài (`prompt`), dạng bài (`type`), trình độ (`level`), chủ đề (`topic`), đáp án đúng (`answers`), dữ liệu riêng của từng dạng (bảng dưới) và lời giải thích không bắt buộc (`explanation`). Không lưu nguồn tài liệu. Test sẽ báo lỗi nếu câu hỏi có trường nào khác.

```json
{
  "id": "q-001",
  "type": "multiple_choice",
  "level": "A2",
  "topic": "shopping",
  "prompt": "How much ___ this shirt?",
  "options": ["is", "are", "does", "do"],
  "answers": ["is"],
  "explanation": "Shirt là danh từ số ít → dùng 'is'."
}
```

| `type` | Trường riêng |
|---|---|
| `translate_en_vi`, `translate_vi_en` | `answers`: các đáp án tham khảo |
| `multiple_choice` | `options` (4), `answers` |
| `fill_blank` | `prompt` chứa `___`, `answers` |
| `reorder` | `words`: từ đã xáo, `answers`: câu đúng |
| `listening` | `audioText`: câu cho trình duyệt đọc; có `options` → máy chấm, không có → người chơi xác nhận |
| `picture` | `image`: emoji, `answers` |
| `rewrite` | `answers`: câu tham khảo (người chơi xác nhận) |

---

## 11. Ghi chú / ý tưởng thêm

_(Bạn ghi thêm mong muốn, ví dụ tham khảo, hình ảnh mẫu ở đây)_

-
