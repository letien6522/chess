# ChessBot – bản offline

## Lần đầu (cần mạng, chỉ 1 lần)
1. Cài Node.js (https://nodejs.org) nếu chưa có.
2. Bấm đúp `setup-offline.bat` (hoặc chạy `npm install` rồi `npm run setup`).
   Lệnh này tải `chess.min.js` và `stockfish.js` vào thư mục `lib/`.

## Sau đó (không cần wifi)
- Chơi thử: `npm start`
- Đóng gói .exe: `npm run dist` → file nằm trong `dist/`

## Chỉnh độ khó bot
Trong `index.html`, hàm `makeBotMove()`, bảng `blunderChance`:
số càng cao bot càng hay đi bừa (dễ hơn).

## Gửi file cho người khác
Đừng nén `dist/` và `node_modules/` (nặng ~450 MB), chỉ cần thư mục này.

## Chơi với bạn (online, cùng wifi)
Nút "👥 CHƠI VỚI BẠN" ở sảnh: hai máy trao đổi mã mời / mã trả lời rồi kết nối trực tiếp (WebRTC).
Khác mạng mà không nối được thì dùng Radmin VPN / ZeroTier / Tailscale rồi chơi như cùng mạng.

## Giải đố cờ
Nút "🧩 GIẢI ĐỐ CỜ" ở sảnh, có 679 bài chiến thuật (ăn quân, chiếu, đòn đôi, chiếu hết...), xếp từ dễ đến khó.
Luật chung cho mọi chế độ: **sai một nước là mất 1 lỗi và qua bài mới; đủ 3 lỗi thì thua.**
- **Puzzle Rush 1 phút / 5 phút**: giải càng nhiều càng tốt, bài khó dần. Kỷ lục riêng cho từng chế độ.
- **Không giới hạn thời gian**: chọn "Từ dễ đến khó" (mỗi lượt chơi bắt đầu từ bài dễ nhất), "Tự động theo rating" hoặc một mức Dễ / Trung bình / Khó / Rất khó.
  - **Gợi ý**: bấm lần 1 tô ô quân cần đi màu xanh dương nhạt; bấm lần 2 tô thêm ô đích và hiện nước đi.
  - **Bài tiếp**: sau khi giải xong thì sang bài mới; bấm khi chưa giải thì tính là bỏ qua và mất 1 lỗi.
- Rating đố, tổng bài đã giải và kỷ lục được lưu cho lần sau.
- Nhập thêm đố Lichess: tải kho đố (Puzzles) từ database.lichess.org, giải nén ra .csv, bấm "Nhập đố Lichess". App đọc ~6 MB đầu file (tối đa 3000 bài) và trộn vào kho đố.

## Chơi offline
- Đấu bot, giải đố, xem lại ván: **không cần mạng** (quân cờ, Stockfish, âm thanh đều nằm sẵn trong thư mục).
- Hãy chạy bằng `npm start` / file `.exe`, hoặc `npm run server` rồi mở `http://localhost:3000`.
  Không mở bằng cách bấm đúp `index.html` trong Chrome (trình duyệt chặn Stockfish ở chế độ file://).
- Muốn bộ quân cờ đẹp hơn: chạy `npm run setup` một lần khi có mạng (không tải được thì vẫn dùng bộ có sẵn).

## Chơi online mọi mạng (wifi khác nhau, 4G/5G, ở xa, web <-> .exe)
Cách ổn định nhất là dùng máy chủ relay (`server/relay.js`, không cần cài thêm thư viện, cần Node 18+).
1. Đưa cả thư mục này lên nơi chạy Node (Render, Railway, Fly.io hoặc VPS).
   - Lệnh chạy: `node server/relay.js` (hoặc `npm run server`). Cổng lấy từ biến `PORT`.
   - Kiểm tra: mở `https://TEN-CUA-BAN/health` thấy `{"ok":true,"relay":true,...}` là được.
2. **Chơi trên web:** mở `https://TEN-CUA-BAN` trên điện thoại/máy tính/iPad. Web tự dùng relay, không cần nhập gì.
3. **Chơi bằng .exe:** mở "👥 CHƠI VỚI BẠN", dán `https://TEN-CUA-BAN` vào ô "Máy chủ relay" (app nhớ cho lần sau).
4. Một người bấm "Tạo mã phòng mới", người kia nhập mã 6 số ở tab "Vào phòng". Web và .exe chơi chung được với nhau.
- Gói miễn phí của nhiều nơi sẽ "ngủ" khi lâu không dùng, lần mở đầu có thể chậm 30-60 giây.
- Nếu không dùng relay thì app vẫn nối trực tiếp (PeerJS): ổn khi cùng wifi, nhưng 4G/5G hoặc mạng công ty có thể không nối được.

## Bot nói chuyện & chat online
- Khi đấu với bot, bot sẽ nhắn một câu ngắn trong bong bóng dưới tên bot (chào hỏi, khi bị ăn quân, khi chiếu, khi hơn/kém quân, cuối ván...). Lời thoại tùy Elo của bot. Tắt/bật tại nút "🎨 Giao diện" -> "Bot nói chuyện".
- Khi chơi online, khung "💬 Chat với đối thủ" hiện ở thanh bên, có sẵn vài câu nhanh (👍, GG, ...). Có nút tắt tin nhắn của đối thủ nếu bị làm phiền.

## Độ khó của bot
- 31 bot từ 100 đến 2800 Elo (100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 850, 900, 1000 ... 2800), mỗi bot có tên riêng, chia theo nhóm trong danh sách chọn.
- **Robo (bot tùy chỉnh):** chọn "⚙️ Robo" rồi kéo thanh từ Lv 1 đến Lv 25 (Lv 1 = 100 Elo, Lv 20 = 2000, Lv 25 = 2800).
- Elo chỉ là ước lượng tương đối, không phải Elo thật của chess.com. Bot cấp rất cao (2500+) cần máy khỏe mới đạt hết sức; điện thoại yếu sẽ chơi yếu hơn nhãn.

## Phân tích ván
- Sau khi kết thúc ván, bấm "📊 Phân tích trận đấu" (hoặc "Xem lại ván đấu"). Máy chấm từng nước theo mức mất "xác suất thắng", kèm độ chuẩn xác của hai bên.
- **💡 Giải thích:** cho biết cơ hội thắng trước và sau nước đi, nước tốt hơn (mũi tên xanh) kèm đường đi gợi ý, và đối thủ có thể đáp thế nào nếu bạn đi sai.
- **🔬 Phân tích kỹ:** máy tính lại sâu hơn các nước nghi sai (tối đa 10 nước mất nhiều nhất) rồi cập nhật đánh giá. Có thể mất vài chục giây, lâu hơn trên điện thoại.
- Đây là Stockfish chạy bằng JavaScript nên yếu hơn và chậm hơn bản chess.com; đánh giá chỉ mang tính tham khảo.
