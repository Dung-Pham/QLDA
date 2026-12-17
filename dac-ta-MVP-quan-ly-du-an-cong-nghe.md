# Đặc tả MVP -- Hệ thống quản lý dự án Công nghệ

**Mục tiêu:** Xây dựng trong 1 ngày một MVP có thể sử dụng nội bộ để
quản lý tập trung các dự án phần mềm, website, công cụ và tự động hóa AI
của phòng Công nghệ; đồng thời giúp Ban quản lý và các phòng ban phối
hợp theo dõi, xác nhận yêu cầu, kiểm thử và nghiệm thu.

## 1. Bối cảnh và vấn đề cần giải quyết

Phòng Công nghệ xây dựng công cụ, phần mềm, website và giải pháp tự động
hóa AI để hỗ trợ các phòng ban. Quy trình hiện tại còn thiếu cơ chế quản
lý thống nhất:

-   Chưa có nơi quản lý tập trung kế hoạch, tiến độ và trạng thái dự án.
-   Yêu cầu đầu vào chưa được phân tích, thống nhất và xác nhận rõ ràng.
-   Công nghệ và phòng ban đối tác thường chờ nhau: Công nghệ chờ người
    dùng kiểm thử, phòng ban chờ bản dùng được.
-   Không có giới hạn rõ ràng cho từng giai đoạn, khiến dự án kéo dài.
-   Phòng ban thường muốn sản phẩm hoàn hảo mới đưa vào sử dụng, làm
    chậm việc bàn giao và khởi động dự án tiếp theo.
-   Sau khi phát triển vẫn phải sửa nhiều lần do cách hiểu yêu cầu ban
    đầu không giống nhau.

Hệ thống cần giải quyết trọng tâm các vấn đề trên, không hướng tới một
phần mềm quản trị doanh nghiệp quá lớn.

## 2. Mục tiêu của MVP

1.  Quản lý tập trung toàn bộ dự án Công nghệ.
2.  Chuẩn hóa quy trình từ tiếp nhận yêu cầu đến bàn giao và cải tiến.
3.  Ghi nhận rõ người chịu trách nhiệm ở cả hai phía: Công nghệ và phòng
    ban yêu cầu.
4.  Lưu trữ yêu cầu, tài liệu, phiên bản và xác nhận của các bên.
5.  Theo dõi công việc, tiến độ, hạn xử lý và trạng thái đang chờ bên
    nào.
6.  Quản lý kiểm thử, phản hồi, nghiệm thu và yêu cầu thay đổi.
7.  Cung cấp dashboard/báo cáo cho Ban quản lý.
8.  Tạo cơ chế bàn giao theo phiên bản, tránh chờ sản phẩm hoàn hảo mới
    đưa vào sử dụng.

## 3. Phạm vi chức năng

### 3.1. Dashboard tổng quan

Hiển thị các thông tin quan trọng:

-   Tổng số dự án: đang triển khai, hoàn thành, tạm dừng, quá hạn.
-   Dự án có nguy cơ trễ hạn.
-   Dự án đang chờ phòng ban phản hồi/xác nhận/kiểm thử.
-   Dự án đang chờ Công nghệ xử lý.
-   Công việc quá hạn và công việc sắp đến hạn.
-   Các yêu cầu thay đổi đang chờ duyệt.
-   Các dự án cần Ban quản lý quyết định.
-   Tiến độ theo phòng ban hoặc người phụ trách.

Dashboard cần hỗ trợ hai góc nhìn: - **Ban quản lý:** nhìn nhanh tình
hình toàn bộ dự án, điểm nghẽn và việc cần quyết định. - **Nhóm thực
hiện:** nhìn các dự án, công việc và phản hồi đang liên quan đến mình.

### 3.2. Quản lý dự án

Thông tin chính của một dự án:

-   Mã dự án, tên dự án.
-   Mô tả vấn đề và mục tiêu.
-   Phòng ban yêu cầu.
-   Người đầu mối phía phòng ban.
-   Người phụ trách phía Công nghệ.
-   Thành viên tham gia.
-   Mức độ ưu tiên.
-   Ngày bắt đầu, hạn dự kiến, ngày hoàn thành thực tế.
-   Giai đoạn hiện tại.
-   Trạng thái dự án.
-   Phạm vi công việc đã thống nhất.
-   Phiên bản bàn giao hiện tại.
-   Các tài liệu, công việc, phản hồi và lịch sử liên quan.

Trạng thái dự án đề xuất:

-   Mới tiếp nhận.
-   Đang phân tích.
-   Chờ xác nhận yêu cầu.
-   Đang phát triển.
-   Đang kiểm thử.
-   Chờ nghiệm thu.
-   Đã bàn giao.
-   Đang cải tiến.
-   Tạm dừng.
-   Đã đóng.

Mỗi dự án phải có tối thiểu một người phụ trách Công nghệ và một đầu mối
phía phòng ban yêu cầu.

### 3.3. Quản lý yêu cầu và tài liệu

Lưu trữ các nội dung làm căn cứ triển khai:

-   Yêu cầu ban đầu.
-   Biên bản/phân tích yêu cầu.
-   Phạm vi công việc (Scope).
-   Quy trình nghiệp vụ.
-   Thiết kế giải pháp hoặc mô tả chức năng.
-   Tiêu chí nghiệm thu.
-   Hướng dẫn sử dụng và tài liệu bàn giao.

Mỗi tài liệu cần có:

-   Tên và loại tài liệu.
-   Dự án liên quan.
-   Người tạo/cập nhật.
-   Phiên bản.
-   Tệp đính kèm hoặc nội dung.
-   Trạng thái xác nhận.
-   Người cần xác nhận.
-   Thời điểm gửi xác nhận và thời điểm xác nhận.
-   Ghi chú/yêu cầu chỉnh sửa.
-   Lịch sử các phiên bản.

Trạng thái xác nhận tài liệu:

-   Đang soạn.
-   Chờ xác nhận.
-   Đã xác nhận.
-   Yêu cầu chỉnh sửa.

**Nguyên tắc:** Tài liệu/phạm vi đã được xác nhận là căn cứ để phát
triển và nghiệm thu. Nếu thay đổi sau khi xác nhận, cần tạo yêu cầu thay
đổi (Change Request), không tự ý sửa phạm vi cũ.

### 3.4. Quản lý công việc và tiến độ

Mỗi dự án được chia thành các công việc cụ thể.

Thông tin công việc:

-   Tên và mô tả.
-   Dự án liên quan.
-   Người thực hiện.
-   Người giao việc.
-   Ngày bắt đầu, hạn hoàn thành.
-   Mức độ ưu tiên.
-   Trạng thái.
-   Công việc phụ thuộc (nếu có).
-   Bên đang chờ xử lý.
-   Lý do bị chặn.
-   Tệp đính kèm và bình luận.

Trạng thái công việc:

-   Cần thực hiện.
-   Đang thực hiện.
-   Đang chờ phản hồi.
-   Đang bị chặn.
-   Hoàn thành.
-   Đã hủy.

Trường **"Đang chờ bên nào?"** cần có các giá trị như:

-   Không chờ.
-   Chờ Công nghệ.
-   Chờ phòng ban yêu cầu.
-   Chờ Ban quản lý.
-   Chờ bên thứ ba.

Hệ thống cần ghi nhận thời điểm bắt đầu và kết thúc trạng thái chờ để có
thể thống kê thời gian chờ, xác định điểm nghẽn và trách nhiệm xử lý.

### 3.5. Kiểm thử, phản hồi và nghiệm thu

Tách rõ hai hoạt động:

**Technical Testing -- Công nghệ kiểm thử** - Kiểm tra chức năng, luồng
xử lý và lỗi kỹ thuật. - Ghi nhận kết quả kiểm thử. - Xác nhận phiên bản
đủ điều kiện chuyển sang UAT.

**UAT -- Phòng ban sử dụng kiểm thử** - Phòng ban kiểm tra theo nghiệp
vụ thực tế. - Ghi nhận kết quả đạt/chưa đạt. - Có người phụ trách kiểm
thử và thời hạn phản hồi. - Có thể đính kèm ảnh, video hoặc tệp mô tả
lỗi.

Phân loại phản hồi:

-   Lỗi nghiêm trọng: chức năng chính không hoạt động hoặc gây sai lệch
    dữ liệu/nghiệp vụ.
-   Lỗi thông thường: chức năng hoạt động chưa đúng nhưng có thể có
    phương án tạm thời.
-   Thiếu yêu cầu đã thống nhất: sản phẩm chưa đáp ứng nội dung đã được
    xác nhận.
-   Yêu cầu mới: nội dung chưa nằm trong phạm vi đã thống nhất.
-   Đề xuất cải tiến: nâng cao trải nghiệm hoặc tối ưu thêm.

Không gộp lỗi và yêu cầu mới thành một loại. Đây là điểm quan trọng để
tránh việc dự án liên tục phát sinh thêm phạm vi mà không được kiểm
soát.

### 3.6. Quản lý phiên bản và yêu cầu thay đổi

Cho phép quản lý các lần bàn giao:

-   V1: phiên bản đầu tiên đáp ứng các chức năng cốt lõi.
-   V1.1: sửa lỗi và cải tiến nhỏ.
-   V2: bổ sung chức năng hoặc thay đổi lớn.

Mỗi phiên bản có: - Mã/tên phiên bản. - Nội dung bàn giao. - Ngày phát
hành. - Người phụ trách. - Trạng thái. - Kết quả kiểm thử/nghiệm thu. -
Tài liệu hướng dẫn liên quan.

Yêu cầu thay đổi (Change Request) cần có:

-   Nội dung đề xuất.
-   Người đề xuất.
-   Lý do.
-   Mức độ ưu tiên.
-   Ảnh hưởng dự kiến đến phạm vi, thời gian và nguồn lực.
-   Người phê duyệt.
-   Quyết định: chấp nhận, từ chối hoặc để giai đoạn sau.

### 3.7. Trao đổi và lịch sử hoạt động

Không cần xây dựng hệ thống chat riêng trong MVP.

Mỗi dự án, công việc, tài liệu, lỗi hoặc yêu cầu thay đổi có khu vực
bình luận để:

-   Đặt câu hỏi và phản hồi.
-   Ghi nhận quyết định.
-   Làm rõ nội dung cần chỉnh sửa.
-   Lưu lại trao đổi gắn với đúng đối tượng.

Hệ thống tự động ghi lịch sử các hành động quan trọng: tạo/cập nhật dự
án, đổi trạng thái, giao việc, cập nhật hạn, tải tài liệu, xác nhận tài
liệu, tạo lỗi, nghiệm thu và phê duyệt thay đổi.

## 4. Quy trình vận hành chuẩn

### Giai đoạn 1 -- Tiếp nhận yêu cầu

1.  Phòng ban tạo yêu cầu mới.
2.  Mô tả vấn đề đang gặp, mục tiêu mong muốn và mức độ ưu tiên.
3.  Chỉ định đầu mối phía phòng ban.
4.  Công nghệ tiếp nhận và phân công người phụ trách.

**Đầu ra:** Yêu cầu được ghi nhận, có người chịu trách nhiệm và trạng
thái xử lý.

### Giai đoạn 2 -- Phân tích và thống nhất phạm vi

1.  Công nghệ trao đổi với phòng ban.
2.  Làm rõ vấn đề, người dùng, quy trình hiện tại và kết quả mong muốn.
3.  Xác định chức năng cần có và những nội dung chưa làm.
4.  Xác định tiêu chí nghiệm thu.
5.  Tạo tài liệu phân tích và gửi phòng ban xác nhận.

**Điều kiện chuyển giai đoạn:** Phạm vi và yêu cầu cốt lõi đã được xác
nhận.

### Giai đoạn 3 -- Thiết kế giải pháp và lập kế hoạch

1.  Công nghệ đề xuất giải pháp.
2.  Chia thành các mốc hoặc phiên bản.
3.  Xác định công việc, người thực hiện và thời hạn.
4.  Thống nhất kế hoạch bàn giao dự kiến.

**Đầu ra:** Kế hoạch thực hiện có thể theo dõi được.

### Giai đoạn 4 -- Phát triển

1.  Công nghệ thực hiện các công việc.
2.  Cập nhật trạng thái và tiến độ.
3.  Ghi nhận vấn đề phát sinh hoặc điểm đang bị chặn.
4.  Có thể trình diễn bản dùng thử theo từng mốc.

### Giai đoạn 5 -- Kiểm thử và UAT

1.  Công nghệ tự kiểm thử.
2.  Bàn giao phiên bản cho phòng ban kiểm thử.
3.  Phòng ban phản hồi theo tiêu chí đã thống nhất.
4.  Công nghệ phân loại phản hồi thành lỗi, thiếu yêu cầu hoặc yêu cầu
    mới.
5.  Xử lý các lỗi thuộc phạm vi và kiểm thử lại.

### Giai đoạn 6 -- Nghiệm thu và bàn giao

1.  Xác nhận các tiêu chí nghiệm thu.
2.  Ghi nhận người nghiệm thu và kết quả.
3.  Bàn giao phiên bản, tài liệu và hướng dẫn sử dụng.
4.  Chuyển sang trạng thái đã bàn giao/đang sử dụng.

### Giai đoạn 7 -- Theo dõi và cải tiến

1.  Thu thập phản hồi sau khi sử dụng.
2.  Ghi nhận lỗi hoặc nhu cầu mới.
3.  Đưa yêu cầu mới vào Change Request hoặc phiên bản tiếp theo.
4.  Đóng dự án khi hoàn thành mục tiêu hoặc chuyển sang giai đoạn bảo
    trì/cải tiến.

## 5. Nguyên tắc kiểm soát tiến độ và phạm vi

Đây là phần quan trọng nhất để khắc phục tình trạng dự án kéo dài.

### 5.1. Scope Freeze

Sau khi yêu cầu và phạm vi được xác nhận:

-   Không tự ý bổ sung yêu cầu vào phạm vi đang phát triển.
-   Yêu cầu mới phải tạo Change Request.
-   Công nghệ đánh giá ảnh hưởng trước khi nhận.
-   Ban quản lý hoặc người có thẩm quyền quyết định nếu thay đổi ảnh
    hưởng đáng kể đến thời gian/nguồn lực.

### 5.2. Bàn giao theo phiên bản

Không chờ sản phẩm hoàn hảo mới đưa vào sử dụng.

-   Ưu tiên hoàn thành phiên bản đầu tiên với các chức năng cốt lõi.
-   Những cải tiến chưa cấp thiết chuyển sang phiên bản sau.
-   Chỉ trì hoãn bàn giao nếu còn lỗi nghiêm trọng hoặc chưa đáp ứng
    tiêu chí nghiệm thu bắt buộc.

### 5.3. Thời hạn phản hồi

Mỗi yêu cầu xác nhận, kiểm thử hoặc nghiệm thu phải có:

-   Người chịu trách nhiệm.
-   Thời điểm gửi.
-   Hạn phản hồi.
-   Trạng thái.
-   Thời gian đã chờ.

Khi quá hạn, hệ thống hiển thị cảnh báo và đưa vào danh sách cần xử lý.
Có thể cấu hình số ngày phản hồi theo từng loại yêu cầu.

### 5.4. Hiển thị điểm nghẽn

Một dự án không chỉ hiển thị phần trăm tiến độ mà cần thể hiện rõ:

-   Đang thực hiện ở giai đoạn nào.
-   Công việc tiếp theo là gì.
-   Ai đang chịu trách nhiệm.
-   Đang chờ bên nào.
-   Đã chờ bao lâu.
-   Có nguy cơ trễ hạn hay không.

## 6. Người dùng và phân quyền

MVP có 4 nhóm quyền:

  -----------------------------------------------------------------------
  Nhóm người dùng                     Quyền chính
  ----------------------------------- -----------------------------------
  Ban quản lý                         Xem báo cáo toàn hệ thống, xem tiến
                                      độ và điểm nghẽn, xem/phê duyệt các
                                      nội dung cần quyết định

  Quản trị Công nghệ                  Quản lý toàn bộ dự án, người dùng,
                                      phân công, cấu hình và báo cáo

  Thành viên Công nghệ                Xem dự án được phân công, quản lý
                                      công việc, tài liệu, kiểm thử và
                                      cập nhật tiến độ

  Phòng ban đối tác                   Tạo yêu cầu, xem dự án liên quan,
                                      xác nhận tài liệu, kiểm thử, phản
                                      hồi và nghiệm thu
  -----------------------------------------------------------------------

Nguyên tắc phân quyền: - Người dùng phòng ban chỉ xem được dự án mình
được cấp quyền. - Thành viên Công nghệ chỉ được thao tác theo quyền được
giao. - Các thao tác phê duyệt/xác nhận phải lưu người thực hiện và thời
gian. - Không để người dùng thông thường tự sửa lịch sử hoạt động.

## 7. Dashboard và báo cáo quản lý

Các báo cáo nên có trong MVP:

-   Tổng số dự án theo trạng thái.
-   Dự án quá hạn và có nguy cơ trễ.
-   Dự án đang chờ phòng ban.
-   Dự án đang chờ Công nghệ.
-   Công việc quá hạn.
-   Yêu cầu thay đổi đang chờ duyệt.
-   Dự án đã bàn giao trong kỳ.
-   Danh sách việc cần Ban quản lý quyết định.

Các chỉ số có thể phát triển thêm khi đã có dữ liệu vận hành:

-   Thời gian trung bình từ tiếp nhận đến bàn giao.
-   Tỷ lệ dự án đúng hạn.
-   Thời gian chờ trung bình theo từng bên.
-   Tỷ lệ yêu cầu thay đổi sau khi chốt phạm vi.
-   Số lỗi phát hiện trong UAT.
-   Tỷ lệ dự án được đưa vào sử dụng.
-   Số dự án triển khai đồng thời.

Báo cáo tuần nên tóm tắt: 1. Dự án đang triển khai. 2. Dự án đã hoàn
thành. 3. Dự án có nguy cơ trễ. 4. Dự án đang chờ phòng ban. 5. Dự án
đang chờ Công nghệ. 6. Việc cần Ban quản lý quyết định. 7. Kế hoạch tuần
tiếp theo.

## 8. Công nghệ đề xuất

Ưu tiên tốc độ triển khai, tận dụng các thành phần có sẵn và dùng MySQL
làm cơ sở dữ liệu chính.

  -----------------------------------------------------------------------
  Thành phần                          Công nghệ
  ----------------------------------- -----------------------------------
  Backend                             Laravel

  Admin UI / CRUD                     Filament

  Frontend tương tác                  Livewire và Tailwind CSS (theo bộ
                                      công cụ Filament)

  Database                            MySQL

  Authentication                      Laravel / Filament

  Phân quyền                          Laravel Policies + package phân
                                      quyền phù hợp

  Lưu trữ tệp                         Laravel Filesystem

  Nhật ký hoạt động                   Activity Log hoặc cơ chế audit log
                                      tương đương

  Triển khai                          Docker hoặc môi trường PHP phù hợp
  -----------------------------------------------------------------------

**Lựa chọn triển khai:** Laravel + Filament + MySQL. Dùng Filament để
tạo nhanh form, bảng dữ liệu, bộ lọc, trang chi tiết và dashboard; tránh
tự xây dựng các màn hình quản trị cơ bản.

Không xây dựng microservices trong MVP. Ưu tiên một ứng dụng thống nhất,
cấu trúc module rõ ràng.

## 9. Cấu trúc dữ liệu đề xuất

Các bảng cốt lõi:

  Bảng                  Mục đích
  --------------------- ------------------------------------
  users                 Người dùng hệ thống
  departments           Phòng ban
  roles / permissions   Vai trò và quyền
  projects              Thông tin dự án
  project_members       Thành viên và quyền tham gia dự án
  requirements          Yêu cầu và phạm vi
  milestones            Các mốc dự án
  tasks                 Công việc
  task_dependencies     Quan hệ phụ thuộc giữa công việc
  documents             Thông tin tài liệu
  document_versions     Phiên bản tài liệu
  approvals             Yêu cầu và kết quả xác nhận
  issues                Lỗi và phản hồi kiểm thử
  releases              Phiên bản bàn giao
  change_requests       Yêu cầu thay đổi
  comments              Bình luận theo đối tượng
  activities            Lịch sử hoạt động

Có thể điều chỉnh cấu trúc bảng khi triển khai, nhưng cần giữ các quan
hệ chính: - Một dự án có nhiều thành viên, yêu cầu, mốc, công việc, tài
liệu, lỗi, phiên bản và yêu cầu thay đổi. - Một tài liệu có nhiều phiên
bản. - Một tài liệu/phiên bản có thể có nhiều lần xác nhận. - Một công
việc có người thực hiện và có thể phụ thuộc vào công việc khác. - Mọi
thay đổi quan trọng đều có lịch sử người thực hiện và thời điểm.

## 10. Kế hoạch xây dựng trong 1 ngày

Mục tiêu trong ngày là hoàn thành MVP chạy được, có thể tạo dự án và vận
hành một luồng công việc mẫu. Không đặt mục tiêu hoàn thiện mọi tính
năng nâng cao.

### Giai đoạn 1 -- Khởi tạo (khoảng 1 giờ)

-   Tạo project Laravel mới.
-   Cấu hình MySQL.
-   Cài đặt Filament.
-   Thiết lập đăng nhập.
-   Tạo layout/panel quản trị.
-   Chuẩn bị cấu hình môi trường và chạy ứng dụng.

**Kết quả:** Có thể đăng nhập vào hệ thống.

### Giai đoạn 2 -- Database và phân quyền (khoảng 1--1,5 giờ)

-   Tạo migrations cho các bảng cốt lõi.
-   Thiết lập quan hệ model.
-   Tạo dữ liệu mẫu.
-   Thiết lập 4 nhóm quyền.
-   Kiểm tra giới hạn truy cập theo dự án/phòng ban.

**Kết quả:** Database và quyền truy cập hoạt động.

### Giai đoạn 3 -- Dự án và công việc (khoảng 2 giờ)

-   CRUD dự án.
-   Gán đầu mối hai phía.
-   Quản lý thành viên.
-   CRUD công việc.
-   Trạng thái, hạn xử lý và bên đang chờ.
-   Bộ lọc theo trạng thái, phòng ban, người phụ trách và hạn.

**Kết quả:** Có thể tạo dự án và quản lý tiến độ.

### Giai đoạn 4 -- Tài liệu, xác nhận và kiểm thử (khoảng 2 giờ)

-   Upload và quản lý tài liệu.
-   Trạng thái xác nhận tài liệu.
-   Lưu người xác nhận và thời điểm.
-   Tạo lỗi/phản hồi UAT.
-   Phân loại lỗi và yêu cầu mới.
-   Tạo yêu cầu thay đổi cơ bản.
-   Ghi bình luận và lịch sử.

**Kết quả:** Có thể thống nhất yêu cầu, gửi kiểm thử và ghi nhận phản
hồi.

### Giai đoạn 5 -- Dashboard (khoảng 1 giờ)

-   Thống kê dự án theo trạng thái.
-   Danh sách dự án quá hạn.
-   Danh sách đang chờ từng bên.
-   Công việc cần xử lý.
-   Các yêu cầu đang chờ xác nhận/phê duyệt.

**Kết quả:** Ban quản lý và nhóm thực hiện có màn hình theo dõi.

### Giai đoạn 6 -- Kiểm thử và triển khai (khoảng 1--1,5 giờ)

-   Tạo tài khoản đại diện cho từng nhóm quyền.
-   Tạo một dự án mẫu.
-   Chạy thử toàn bộ quy trình từ tiếp nhận đến nghiệm thu.
-   Kiểm tra quyền xem/sửa dữ liệu.
-   Kiểm tra upload tệp và lịch sử.
-   Sửa lỗi nghiêm trọng.
-   Triển khai lên môi trường nội bộ.

**Kết quả:** MVP có thể đưa vào thử nghiệm nội bộ.

> Thời gian trên là mục tiêu sprint trong điều kiện môi trường đã sẵn
> sàng và AI coding agent có thể thao tác trực tiếp. Nếu phát sinh vấn
> đề hạ tầng hoặc lỗi nền tảng, ưu tiên hoàn thành luồng nghiệp vụ cốt
> lõi trước dashboard và các tính năng phụ.

## 11. Phân công AI coding agent

Có thể chia công việc cho agent theo các vai trò, nhưng nên giữ một
nguồn code và một người/agent điều phối để tránh xung đột.

### Agent 1 -- Architect / Điều phối

-   Đọc đặc tả.
-   Chốt cấu trúc dự án, database và quan hệ.
-   Chia task nhỏ theo thứ tự phụ thuộc.
-   Kiểm tra tính nhất quán giữa các module.
-   Không tự ý mở rộng phạm vi MVP.

### Agent 2 -- Backend

-   Tạo migrations, models, relationships.
-   Xây dựng logic dự án, công việc, tài liệu, xác nhận, kiểm thử và
    Change Request.
-   Xây dựng policies và kiểm soát quyền.
-   Viết validation cho dữ liệu đầu vào.

### Agent 3 -- Filament UI

-   Tạo Resources, Forms, Tables, Filters và Pages.
-   Xây dựng dashboard.
-   Tối ưu trải nghiệm thao tác cho người dùng nội bộ.
-   Ưu tiên giao diện rõ ràng, ít bước, dễ sử dụng.

### Agent 4 -- QA

-   Kiểm tra luồng nghiệp vụ từ đầu đến cuối.
-   Kiểm tra phân quyền bằng các tài khoản khác nhau.
-   Kiểm tra trạng thái và điều kiện chuyển giai đoạn.
-   Kiểm tra upload, xác nhận, bình luận và lịch sử.
-   Báo lỗi có bước tái hiện cụ thể.

**Nguyên tắc phối hợp:** Không để nhiều agent cùng sửa một file hoặc
cùng thay đổi schema mà không điều phối. Hoàn thành từng module, chạy
kiểm tra, sau đó mới chuyển module tiếp theo.

## 12. Tiêu chí nghiệm thu MVP

MVP được xem là đạt khi thực hiện được các luồng sau:

-   [ ] Người dùng đăng nhập được.
-   [ ] Quản trị tạo được phòng ban và tài khoản.
-   [ ] Tạo được dự án và gán đầu mối hai phía.
-   [ ] Phòng ban tạo/gửi được yêu cầu.
-   [ ] Công nghệ cập nhật phân tích và phạm vi.
-   [ ] Phòng ban xác nhận hoặc yêu cầu chỉnh sửa tài liệu.
-   [ ] Tạo và giao được công việc.
-   [ ] Theo dõi được hạn và bên đang chờ.
-   [ ] Tải lên và xem được tài liệu.
-   [ ] Tạo được phản hồi/lỗi UAT và phân loại.
-   [ ] Tạo được yêu cầu thay đổi.
-   [ ] Ghi nhận được kết quả nghiệm thu/bàn giao.
-   [ ] Dashboard thể hiện đúng trạng thái dự án và điểm nghẽn.
-   [ ] Người dùng phòng ban không xem được dự án ngoài phạm vi được
    cấp.
-   [ ] Các hành động quan trọng có lịch sử.

## 13. Những nội dung chưa làm trong ngày đầu

Để bảo đảm hoàn thành đúng thời hạn, chưa triển khai:

-   Biểu đồ Gantt nâng cao và lập lịch phụ thuộc phức tạp.
-   Chat realtime riêng.
-   Tự động điều hành dự án bằng AI.
-   Tích hợp sâu với email, lịch, công cụ quản lý khác.
-   Ứng dụng mobile riêng.
-   Báo cáo phân tích nâng cao.
-   Workflow tùy biến nhiều tầng.
-   Microservices, Kubernetes hoặc kiến trúc phân tán.

Các nội dung này chỉ xem xét sau khi MVP được sử dụng và có phản hồi
thực tế.

## 14. Yêu cầu bảo mật và vận hành tối thiểu

-   Không lưu mật khẩu dạng văn bản thuần.
-   Sử dụng cơ chế xác thực và phân quyền của framework.
-   Kiểm tra quyền ở phía server, không chỉ ẩn nút trên giao diện.
-   Giới hạn loại tệp và dung lượng upload.
-   Không cho người dùng thông thường sửa/xóa audit log.
-   Có backup MySQL định kỳ trước khi đưa vào sử dụng thật.
-   Tách cấu hình môi trường, không đưa secret vào Git.
-   Có dữ liệu mẫu riêng; không dùng dữ liệu khách hàng thật để thử
    nghiệm.
-   Có cơ chế xử lý lỗi và ghi log ứng dụng.

------------------------------------------------------------------------

## 15. Chỉ dẫn triển khai dành cho AI coding agent

Hãy xây dựng ứng dụng theo đặc tả này với mục tiêu có MVP vận hành được
trong một ngày.

### Nguyên tắc bắt buộc

1.  Dùng Laravel + Filament + MySQL.
2.  Ưu tiên tính năng chạy được, không dành thời gian tạo kiến trúc quá
    phức tạp.
3.  Không tự ý thêm module ngoài phạm vi.
4.  Không tạo dữ liệu giả trong môi trường production.
5.  Thiết lập phân quyền và kiểm tra truy cập ngay từ đầu.
6.  Mọi chức năng phải có validation và xử lý lỗi cơ bản.
7.  Dùng migrations và seeders để có thể khởi tạo lại môi trường.
8.  Sau mỗi module, chạy kiểm tra và sửa lỗi trước khi chuyển tiếp.
9.  Tạo một bộ dữ liệu demo riêng để kiểm thử luồng nghiệp vụ.
10. Cập nhật README với hướng dẫn cài đặt, cấu hình MySQL, chạy
    migration, tạo tài khoản quản trị và khởi động ứng dụng.

### Thứ tự ưu tiên nếu không đủ thời gian

**P0 -- Bắt buộc:** Đăng nhập, phân quyền, dự án, đầu mối hai phía, công
việc, trạng thái chờ, tài liệu và xác nhận, phản hồi UAT, dashboard cơ
bản.

**P1 -- Nên có:** Change Request, phiên bản bàn giao, bình luận, audit
log, báo cáo quá hạn.

**P2 -- Để sau:** Báo cáo nâng cao, tự động nhắc việc, biểu đồ Gantt,
tích hợp ngoài, tính năng AI.

### Định nghĩa hoàn thành

Không đánh giá hoàn thành chỉ vì giao diện đã xuất hiện hoặc CRUD đã tạo
được. Cần chạy thử ít nhất một dự án mẫu theo luồng:

**Tiếp nhận yêu cầu → Phân tích → Xác nhận phạm vi → Lập công việc →
Phát triển → Kiểm thử nội bộ → UAT → Sửa lỗi → Nghiệm thu → Bàn giao.**

Trong quá trình thử, cần xác minh rằng hệ thống thể hiện được ai đang
chịu trách nhiệm, đang chờ bên nào, đã chờ bao lâu và nội dung nào đã
được các bên xác nhận.
