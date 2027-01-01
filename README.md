# Tài chính cá nhân

App ghi thu chi, chia tiền vào từng quỹ và theo dõi khoản nợ. App chạy trên cả điện thoại lẫn máy tính, miễn phí, và dữ liệu nằm trong Google Sheets của chính bạn.

![Ba màn hình của app với số liệu minh họa](anh-giao-dien.png)

*Số liệu trong ảnh chỉ để minh họa.*

## App giúp bạn trả lời những câu hỏi nào

- Tháng này tiền vào bao nhiêu, từ lương hay từ nguồn khác?
- Tiền đã chia cho những việc gì, mỗi quỹ còn lại bao nhiêu?
- Có đủ tiền cho tất cả các quỹ không? Nếu thiếu thì cần kiếm thêm bao nhiêu?
- Với tốc độ hiện tại, khi nào trả hết nợ hoặc đạt mục tiêu tiết kiệm?

## Hiểu cách app hoạt động trong 2 phút

Hãy tưởng tượng mỗi **quỹ** là một phong bì: Nhà ở, Ăn uống, Đi lại, Tiết kiệm. Tiền luôn đi theo ba bước:

```mermaid
flowchart LR
  A["1. Tiền vào<br>Thu"] --> B["2. Chia vào phong bì<br>Chia quỹ"]
  B --> C["3. Lấy từ phong bì ra tiêu<br>Chi"]
```

| Bước | Chuyện xảy ra | Chọn trong app | Kết quả |
|---|---|---|---|
| 1 | Nhận lương 15,000,000 và tiền dự án 3,000,000 | **Thu** | Tổng Thu là 18,000,000 |
| 2 | Chia: Nhà ở 5,000,000, Ăn uống 4,000,000, Đi lại 1,000,000, Tiết kiệm 8,000,000 | **Chia quỹ** | Mỗi quỹ có tiền. Tổng Thu và Tổng Chi không đổi |
| 3 | Đi chợ hết 500,000 | **Chi**, từ quỹ Ăn uống | Tổng Chi là 500,000. Quỹ Ăn uống còn 3,500,000 |

Điểm hay nhầm nhất: **Chia quỹ không phải là tiêu tiền.** Tiền vẫn là của bạn, chỉ được xếp vào đúng phong bì.

### Chọn "Tính chất" nào?

| Loại | Tính chất | Dùng khi |
|---|---|---|
| Thu | Thu nhập | Nhận lương, thưởng, tiền dự án, tư vấn |
| Chi | Chi phí | Tiêu tiền hằng ngày, trả tiền nhà, trả lãi vay |
| Chi | Trả nợ gốc thực tế | Đã nộp tiền để giảm nợ gốc |
| Chia quỹ | Phân bổ thu nhập | Chia tiền vào quỹ để chi dần |
| Chia quỹ | Gom tích lũy | Để dành tiền để tiết kiệm hoặc chờ trả nợ |
| Chia quỹ | Chuyển giữa quỹ | Lấy bớt tiền ở quỹ đang dư sang quỹ đang thiếu |

**Gom tích lũy** chưa làm giảm nợ. Dư nợ chỉ giảm khi bạn ghi **Trả nợ gốc thực tế**.

## Tính năng chính

### Tổng quan
- Xem theo tháng hoặc cả năm: Tổng Thu, Tổng Chi, Dòng tiền ròng và Dư nợ còn lại.
- **Phân bổ vào quỹ:** app cho biết còn bao nhiêu tiền chưa chia và gợi ý sẵn số tiền cho từng quỹ. Bạn sửa tùy ý, app tự tính %.
- **Cân đối tháng này:** cho biết thu nhập có đủ cho các quỹ không, thiếu ở quỹ nào, và cần kiếm thêm bao nhiêu.
- **Thu nhập:** tách Lương và Thu nhập khác, có biểu đồ 12 tháng.
- **Thực tế so với hạn mức:** thanh xanh là trong mức cho phép, thanh đỏ là đã chi vượt.
- **Dự báo:** tháng dự kiến hết nợ hoặc đạt mục tiêu, dựa trên số tiền bạn để dành trung bình mỗi tháng. Dự báo chưa tính lãi vay phát sinh.

### Ghi chép
- Ghi một khoản chỉ cần chọn loại, nhập số tiền và chọn quỹ. Ngày mặc định là hôm nay.
- Lưu xong một khoản thu, app mở luôn bảng chia tiền.
- **Nhân bản:** khoản lặp lại hằng tháng (tiền nhà, tiền điện, lãi vay) chỉ cần bấm Nhân bản trong Lịch sử. App điền sẵn mọi thứ với ngày hôm nay, bạn xem lại rồi lưu.
- **Chuyển giữa quỹ:** chuyển tiền từ quỹ này sang quỹ khác, app không cho chuyển quá số dư.
- Tìm kiếm, lọc, sửa và xóa các khoản đã ghi.

### Mục tiêu, nợ
- Theo dõi nhiều khoản nợ, số dư các quỹ và mục tiêu tích lũy.
- Tính **điểm hòa vốn khi trả nợ trước hạn:** `(phí phạt % / lãi suất %) x 12`. Ví dụ phí phạt 2%, lãi suất 8%/năm thì hòa vốn sau 3 tháng. Nếu khoản vay còn dài hơn 3 tháng, trả trước có lợi.

### Cài đặt
- Thêm, sửa, xóa quỹ và hạn mức. Đổi màu nhãn, nguồn thu nhập, đơn vị tiền và ngày bắt đầu chu kỳ (ví dụ ngày nhận lương).
- **Xuất JSON hoặc CSV** để sao lưu.
- **Nhập JSON** để khôi phục: chỉ thêm phần còn thiếu, hoặc thay toàn bộ theo file. App tự tải về bản sao lưu hiện tại trước khi thay.

## Cài đặt cho riêng bạn

Cần một tài khoản Google và khoảng 15 phút trên máy tính. Mỗi người dùng một file Google Sheets riêng, nên không ai thấy dữ liệu của ai.

### Bước 1: Tạo nơi lưu dữ liệu
1. Tạo một Google Sheets trống và đặt tên `FlowRecord_DB`.
2. Vào **Tiện ích mở rộng > Apps Script**, xóa mã có sẵn, rồi dán toàn bộ nội dung file [`Code.gs`](Code.gs).
3. Ở dòng `const SYNC_KEY = 'DOI_MA_NAY';`, thay `DOI_MA_NAY` bằng mã của bạn. Nên dùng từ 10 ký tự, có cả chữ và số. Đây cũng là mã đăng nhập app.
4. Bấm **Lưu**, chọn hàm `khoiTaoDatabase` rồi bấm **Chạy**. Khi Google hỏi quyền, chọn tài khoản của bạn. Nếu Google báo ứng dụng chưa xác minh, chọn **Nâng cao > Đi tới dự án**. Mã này chạy trong tài khoản của chính bạn.

### Bước 2: Lấy đường link kết nối
1. Bấm **Triển khai > Triển khai mới**, bấm biểu tượng bánh răng và chọn **Ứng dụng web**.
2. Đặt "Thực thi dưới dạng" là **Tôi** và "Người có quyền truy cập" là **Bất kỳ ai**.
3. Bấm **Triển khai** và sao chép URL kết thúc bằng `/exec`.

### Bước 3: Mở app
1. Mở trang web của app. Bạn có thể dùng địa chỉ GitHub Pages do người chia sẻ gửi, hoặc tự đưa `index.html` lên GitHub Pages của mình.
2. Dán URL `/exec`, nhập mã và bấm **Đăng nhập**. Mỗi thiết bị chỉ cần nhập URL một lần.
3. Để dùng trên điện thoại, vào **Cài đặt > Sao chép liên kết**, gửi cho chính bạn rồi mở trên điện thoại. Liên kết có sẵn URL, bạn chỉ cần nhập mã.
4. Trong trình duyệt điện thoại, chọn **Thêm vào màn hình chính** để mở như một app.

### Bước 4: Thiết lập lần đầu
1. Trong **Cài đặt**, thêm các quỹ của bạn và hạn mức mỗi tháng. Với quỹ tiết kiệm hoặc quỹ trả nợ, đánh dấu **Đây là quỹ tích lũy**.
2. Nhập lương dự kiến mỗi tháng và sửa các nguồn thu nhập khác.
3. Nếu có nợ, thêm trong tab **Mục tiêu, nợ**.
4. Ghi khoản thu đầu tiên và chia vào các quỹ.

Muốn xem trước khi cài, bấm **Dùng tạm, chưa kết nối** ở màn hình đăng nhập. Ở chế độ này, dữ liệu chỉ nằm trên máy và chưa được khóa bằng mã.

## Dữ liệu và bảo mật

- Dữ liệu nằm trong Google Sheets của bạn. Mã nguồn trong repository này không chứa dữ liệu của ai.
- Bản lưu trên thiết bị được mã hóa bằng mã đăng nhập. App không lưu mã và tự khóa khi bạn không dùng.
- Đừng chia sẻ URL `/exec`, mã đăng nhập, hoặc liên kết có phần `?kn=` ở cuối.
- Đừng đưa `Code.gs` đã điền mã thật lên GitHub.
- App không chặn được người đang dùng máy có sẵn tài khoản Google của bạn, vì họ mở thẳng được Google Sheets. Hãy khóa màn hình khi rời máy.

## Câu hỏi thường gặp

**Có mất phí không?** Không. App dùng gói miễn phí của Google và GitHub.

**Mất mạng thì sao?** Nếu app đang mở, bạn vẫn ghi được và app sẽ gửi dữ liệu khi có mạng lại. Để mở app từ đầu thì cần có mạng.

**Quên mã thì sao?** Mở Apps Script trong file Google Sheets của bạn và xem dòng `SYNC_KEY`.

**Muốn đổi mã?** Sửa `SYNC_KEY` trong Apps Script, rồi vào **Triển khai > Quản lý các tùy chọn triển khai > Chỉnh sửa > Phiên bản mới > Triển khai**. URL giữ nguyên.

**Lỡ xóa nhầm thì sao?** Vào Cài đặt, chọn Nhập JSON với bản sao lưu gần nhất, rồi chọn "Chỉ thêm phần còn thiếu". Nên xuất JSON mỗi tháng một lần.

**Sửa trực tiếp trong Google Sheets được không?** Được. App sẽ nhận thay đổi ở lần đồng bộ sau. Đừng đổi tên sheet hay thứ tự cột.

**Hai thiết bị cùng sửa một khoản thì sao?** App giữ bản được gửi lên sau.

## Cập nhật lên bản mới

1. Thay `index.html` trên GitHub Pages trước, rồi đóng hẳn app và mở lại trên mọi thiết bị.
2. Mở Apps Script, chép lại mã `SYNC_KEY` đang dùng. Dán `Code.gs` mới, điền lại mã đó và lưu.
3. Vào **Triển khai > Quản lý các tùy chọn triển khai > Chỉnh sửa > Phiên bản mới > Triển khai**. Đừng chọn "Triển khai mới", vì cách đó tạo ra URL khác.

Dữ liệu trong Google Sheets được giữ nguyên.

## Trong repository có gì

| File | Công dụng |
|---|---|
| `index.html` | Toàn bộ giao diện app |
| `Code.gs` | Mã dán vào Google Apps Script để app đọc và ghi Google Sheets |
| `anh-giao-dien.png` | Ảnh minh họa trong trang này |
