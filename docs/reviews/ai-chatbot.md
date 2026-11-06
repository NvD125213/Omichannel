# AI Chatbot (KG-core) — tài liệu chi tiết gửi khách hàng

Phần dưới đánh số theo cuốn hướng dẫn sử dụng hiện có (tiếp sau mục 8.19 Trò chuyện đa kênh). Có thể cắt nguyên khối **8.20 trở đi** vào bản Word gửi khách. Khối **Ghi chú biên soạn** chỉ dùng nội bộ, không đưa vào bản in.

---

## Ghi chú biên soạn

Đối chiếu với `docs/Mo_ta_Onmichannel.docx` và module `features/chatbot-kg-core` đang chạy trên giao diện.

Tài liệu Omnichannel hiện mô tả console quản trị (dashboard, khách hàng, người dùng, phân quyền, chat Chatwoot) và chỉ nhắc AI Chat ở mức một dòng (`/ai-chat`). Toàn bộ không gian **Hệ thống A.I Agent** chưa có trong bản gửi khách: không có kho tri thức, FAQ, crawl web, cấu hình agent, thử hội thoại, hay khách tiềm năng.

Phần bổ sung bên dưới bám đúng nhãn và thao tác trên giao diện. Những điểm sau **chưa nên viết như năng lực đã hoàn thiện** khi gửi khách:

| Hạng mục                     | Thực tế trên sản phẩm                                                       | Cách xử lý trong bản gửi                                                                         |
| ---------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Báo cáo thống kê             | Các thẻ và biểu đồ đang dùng số liệu mẫu cố định, chưa lấy từ API vận hành. | Giữ mô tả bố cục màn hình. Không cam kết số liệu thời gian thực hay SLA token.                   |
| Nút Lọc trên FAQ             | Nút hiển thị nhưng chưa gắn bộ lọc.                                         | Không mô tả lọc FAQ.                                                                             |
| Khách tiềm năng (Lead)       | Màn hình có tại đường dẫn lead, chưa có mục trên menu sidebar.              | Giữ mục 8.27 nếu khách hàng đã được mở màn này. Nếu chưa phát hành menu, bỏ mục này khỏi bản in. |
| Lịch sử hệ thống             | Mục menu đang tắt trong mã nguồn.                                           | Không đưa vào tài liệu.                                                                          |
| Xung đột tri thức (conflict) | Có trên dịch vụ KG-core, chưa có màn hình quản trị.                         | Không mô tả thao tác giải quyết xung đột.                                                        |

Điều kiện dùng chung: người dùng đã đăng nhập, tenant đã được gán đồ thị tri thức (graph). Nếu chưa có graph, hệ thống không mở không gian AI Agent.

Menu **Hệ thống A.I Agent** và **Thiết lập cấu hình**:

1. Báo cáo thống kê
2. Quản lý tài liệu
3. Quản lý danh sách FAQ
4. Quản lý dữ liệu web
5. Quản lý agent
6. Thử nghiệm Agent

---

8.20. AI Chatbot — tổng quan

8.20.1. Mục đích phần mềm
Mục đích: Cho phép đơn vị tự xây chatbot trả lời khách trên nền tri thức của chính doanh nghiệp, thay vì soạn kịch bản cứng cho từng câu hỏi.
Phạm vi người vận hành làm được trên giao diện:

- Xem màn hình tổng quan vận hành chatbot.
- Đưa tài liệu và trang web vào kho tri thức để agent học.
- Soạn câu hỏi thường gặp và các cách hỏi tương đương.
- Tạo và chỉnh agent: giọng văn, phạm vi được trả lời, FAQ, ghi nhớ hội thoại và thông tin liên hệ cần thu thập.
- Thử hội thoại với agent trước khi đưa ra kênh khách hàng.
- Theo dõi khách tiềm năng mà agent đã ghi nhận (khi màn hình lead được mở).

Đối tượng sử dụng:

- Quản trị viên cấu hình tri thức và agent.
- Nhân viên chăm sóc khách hàng kiểm tra câu trả lời và xử lý khách tiềm năng.
- Người được cấp tài khoản và quyền vào không gian AI Agent.

Điều kiện sử dụng:

- Có tài khoản đăng nhập do quản trị hệ thống cấp.
- Đơn vị đã được gán đồ thị tri thức.
- Trình duyệt hiện đại (Chrome hoặc Edge) và kết nối mạng ổn định.
- Tệp tri thức nên là văn bản đọc được (PDF, DOCX, TXT hoặc định dạng văn bản tương đương). Trang web đưa vào crawl phải truy cập được từ hệ thống.

Kết quả mong đợi: Sau khi có tài liệu hoặc FAQ và một agent đang bật, người vận hành hỏi thử trên màn Thử nghiệm Agent và nhận câu trả lời bám nội dung đã nạp.

Ảnh 1: Menu Hệ thống A.I Agent

8.20.2. Cách agent trả lời khách
Mục đích: Giúp người đọc hiểu thứ tự agent dùng dữ liệu, để cấu hình đúng chỗ.
Nguyên tắc nghiệp vụ:

- Agent ưu tiên câu hỏi thường gặp khi FAQ được bật và câu khách hỏi đủ gần với câu đã soạn.
- Phần còn lại, agent tìm trong tài liệu và trang web đã nạp, rồi soạn câu trả lời theo system prompt và phong cách đã chọn.
- Câu nằm ngoài phạm vi nghiệp vụ được từ chối bằng thông báo đã cấu hình, nếu phạm vi nghiệp vụ đang bật.
- Khi bật ghi nhớ và tư vấn, agent có thể hỏi thêm để làm rõ nhu cầu, xin thông tin liên hệ, rồi ghi nhận khách tiềm năng.

Kết quả mong đợi: Người cấu hình biết phải sửa FAQ, tài liệu, hay phạm vi agent khi một câu trả lời chưa đúng.

Ảnh 2: Sơ đồ nguồn tri thức vào câu trả lời

---

8.21. Báo cáo thống kê

8.21.1. Màn hình Agent Dashboard
Mục đích: Nhìn nhanh tình hình sử dụng chatbot trên một màn hình.
Các bước thực hiện:

1. Mở menu Báo cáo thống kê.
2. Xem bốn thẻ đầu trang: Số lượng khách hàng, khách đang trực tuyến, phiên hội thoại, token đã dùng. Mỗi thẻ có mức tăng hoặc giảm so với kỳ trước.
3. Xem biểu đồ token và biểu đồ phiên hội thoại.
4. Xem biểu đồ tròn tỷ lệ phản hồi và biểu đồ thống kê theo người dùng.
5. Mở tab chủ đề quan tâm để xem nhóm nội dung khách hỏi nhiều.

Kết quả mong đợi: Người vận hành nắm được các nhóm chỉ số đang được theo dõi trên dashboard.

Ảnh 3: Màn hình Agent Dashboard

---

8.22. Quản lý tài liệu

8.22.1. Danh sách tài liệu
Mục đích: Theo dõi nguồn tri thức dạng tệp mà agent được phép học.
Các thao tác chính:

1. Mở menu Quản lý tài liệu.
2. Quan sát các cột: Tài liệu, Định dạng, Trạng thái, Tiến trình, Nguồn, Thêm lúc, Chất lượng.
3. Dùng nút Cột hiển thị để bật hoặc tắt cột.
4. Chọn một dòng để mở bảng chi tiết bên phải.
5. Khi danh sách trống, màn hình báo Chưa có tài liệu.

Trạng thái thường gặp trên dòng tài liệu:

- Trong hàng đợi, Đang chờ, Đang xử lý, Đang chạy: hệ thống đang đọc và học tệp.
- Sẵn sàng hoặc Hoàn tất: agent đã dùng được nội dung.
- Lỗi hoặc Từ chối: tệp không học được; xem chi tiết để biết thông báo lỗi.
- Bỏ qua: tệp không được đưa vào kho.

Kết quả mong đợi: Người vận hành biết tệp nào đã sẵn sàng và tệp nào cần tải lại.

Ảnh 4: Danh sách tài liệu

8.22.2. Tải lên tài liệu
Mục đích: Thêm tệp mới vào kho tri thức.
Các bước thực hiện:

1. Tại màn hình Tài liệu, nhấn Thêm.
2. Trong hộp thoại Tải lên tài liệu, kéo thả tệp vào vùng chọn hoặc bấm để chọn tệp.
3. Kiểm tra tên tệp đã chọn.
4. Xác nhận tải lên.
5. Đóng hộp thoại. Dòng mới xuất hiện với trạng thái đang xử lý.
6. Theo dõi cột Tiến trình đến khi trạng thái chuyển sang sẵn sàng.

Kết quả mong đợi: Tệp được đưa vào hàng xử lý. Thông báo xác nhận nêu rõ tệp đang được xử lý.

Ảnh 5: Hộp thoại tải lên tài liệu

8.22.3. Xem chi tiết và nội dung đã trích
Mục đích: Kiểm tra hệ thống đã đọc được gì từ tệp trước khi dùng cho khách.
Các bước thực hiện:

1. Chọn tài liệu trong danh sách.
2. Đọc thông tin tệp trên bảng chi tiết: tên, định dạng, nguồn, trạng thái, điểm chất lượng nếu có.
3. Mở phần Xem trước nội dung khi trạng thái đã sẵn sàng.
4. Nếu bản xem trước ghi nhận nội dung đã được rút gọn, hiểu rằng đây là đoạn trích, không phải toàn bộ tệp gốc.

Kết quả mong đợi: Người vận hành đối chiếu được nội dung trích với tệp đã tải lên.

Ảnh 6: Bảng chi tiết tài liệu

8.22.4. Xóa tài liệu
Mục đích: Gỡ một tệp khỏi kho khi nội dung hết hiệu lực hoặc tải nhầm.
Các bước thực hiện:

1. Chọn tài liệu cần gỡ.
2. Nhấn Xóa.
3. Xác nhận trên hộp thoại.

Kết quả mong đợi: Tệp biến mất khỏi danh sách và không còn được agent dùng làm căn cứ trả lời.

Ảnh 7: Xác nhận xóa tài liệu

---

8.23. Quản lý danh sách FAQ

8.23.1. Danh sách FAQ
Mục đích: Quản lý các cặp câu hỏi và câu trả lời mà agent được phép trả lời trực tiếp.
Các thao tác chính:

1. Mở menu Quản lý danh sách FAQ.
2. Xem từng mục: câu hỏi, trạng thái kích hoạt, thời điểm cập nhật.
3. Chọn một mục để mở bảng soạn bên phải.
4. Nhấn Thêm FAQ khi cần tạo mới.

Kết quả mong đợi: Người vận hành thấy FAQ nào đang được agent sử dụng.

Ảnh 8: Danh sách FAQ

8.23.2. Thêm FAQ
Mục đích: Đưa một câu trả lời chuẩn vào agent cho nhóm câu hỏi lặp lại.
Các bước thực hiện:

1. Nhấn Thêm FAQ.
2. Nhập Câu hỏi. Đây là câu chính agent dùng để nhận diện.
3. Nhập Câu trả lời. Đây là nội dung agent trả khi khớp câu hỏi.
4. Giữ công tắc Kích hoạt FAQ ở trạng thái bật nếu muốn agent dùng ngay.
5. Nếu cần các cách hỏi khác, sang mục Câu hỏi tương đương:
   - Nhập số lượng biến thể (từ 1 đến 20).
   - Nhấn Gợi ý biến thể để hệ thống đề xuất các cách hỏi khác từ câu hỏi và câu trả lời đã nhập.
   - Hoặc gõ thêm từng biến thể vào ô Thêm biến thể thủ công rồi thêm vào danh sách.
   - Gỡ biến thể không phù hợp trước khi lưu.
6. Nhấn Thêm FAQ.

Câu hỏi và câu trả lời đều bắt buộc. Nút lưu chỉ bấm được khi form hợp lệ.

Kết quả mong đợi: FAQ mới xuất hiện trong danh sách và được agent dùng khi đang bật.

Ảnh 9: Form thêm FAQ và câu hỏi tương đương

8.23.3. Cập nhật và xóa FAQ
Mục đích: Sửa nội dung đã phát hành hoặc ngừng một câu trả lời không còn đúng.
Các bước thực hiện:

1. Chọn FAQ cần sửa.
2. Chỉnh câu hỏi, câu trả lời, trạng thái kích hoạt hoặc danh sách biến thể.
3. Nhấn Cập nhật.
4. Để gỡ hẳn, nhấn Xóa FAQ và xác nhận.

Kết quả mong đợi: Bản ghi được cập nhật ngay trên danh sách. FAQ đã tắt không còn được agent chọn.

Ảnh 10: Cập nhật FAQ

---

8.24. Quản lý dữ liệu web

8.24.1. Danh sách job thu thập
Mục đích: Theo dõi các lần thu thập nội dung website đã đưa vào kho tri thức.
Các thao tác chính:

1. Mở menu Quản lý dữ liệu web.
2. Xem danh sách job: địa chỉ gốc, trạng thái, thời điểm tạo và số liệu đã thu (trang chấp nhận, bỏ qua, lỗi).
3. Chọn một job để mở danh sách trang bên phải.
4. Khi chưa có job, màn hình báo Chưa có job crawl. Nhấn Dữ liệu web mới để tạo lần thu thập đầu tiên.

Kết quả mong đợi: Người vận hành biết lần crawl nào đã xong và trang nào đã vào kho.

Ảnh 11: Danh sách job dữ liệu web

8.24.2. Tạo lần thu thập mới
Mục đích: Lấy nội dung từ website của đơn vị để agent trả lời theo trang đang công bố.
Các bước thực hiện:

1. Nhấn Dữ liệu web mới.
2. Nhập URL khởi tạo. Mỗi địa chỉ một dòng hoặc cách nhau bởi dấu phẩy. Đây là trang bắt đầu thu thập. Bắt buộc có ít nhất một URL.
3. Điền các giới hạn nếu cần:
   - Domain được phép: chỉ đi vào các tên miền đã thêm. Gõ tên miền rồi nhấn Enter.
   - Đường dẫn bao gồm: chỉ lấy các đường dẫn khớp danh sách, ví dụ `/docs`.
   - Đường dẫn chặn: bỏ qua các đường dẫn khớp danh sách, ví dụ trang đăng nhập.
   - Số trang tối đa: trần số trang của một job.
   - Độ sâu tối đa: số bước liên kết tính từ URL khởi tạo. Giá trị 0 nghĩa là chỉ lấy đúng các URL đã chỉ định.
   - Chất lượng tối thiểu: điểm sàn để nhận nội dung trang.
   - Token mỗi chunk và Token chồng lấn: cách cắt nhỏ trang khi đưa vào kho. Giữ giá trị mặc định nếu chưa có yêu cầu tinh chỉnh.
4. Giữ Tuân thủ robots.txt nếu website có quy tắc cấm thu thập.
5. Bật Crawl lại bắt buộc chỉ khi cần lấy lại trang đã có trong kho.
6. Nhấn Chạy thử.
7. Ở danh sách URL bên phải, bỏ chọn hoặc xóa những địa chỉ không muốn học.
8. Nhấn Đưa vào hàng đợi.

Kết quả mong đợi: Hệ thống báo đã đưa job vào hàng đợi và quay về danh sách dữ liệu web. Job mới xuất hiện với trạng thái đang xử lý.

Ảnh 12: Form thu thập dữ liệu web và danh sách chạy thử

8.24.3. Xem trang của một job
Mục đích: Kiểm tra từng URL đã được nhận, bỏ qua hay lỗi.
Các bước thực hiện:

1. Chọn job trên danh sách.
2. Đọc từng trang: địa chỉ, tiêu đề, trạng thái, lý do bỏ qua hoặc lỗi nếu có.
3. Đối chiếu với trang gốc khi một URL bị từ chối hoặc điểm chất lượng thấp.

Kết quả mong đợi: Người vận hành biết trang nào agent sẽ dùng và trang nào cần nới bộ lọc rồi chạy lại.

Ảnh 13: Danh sách trang của một job crawl

---

8.25. Quản lý agent

8.25.1. Danh sách agent
Mục đích: Xem các agent tri thức của đơn vị và trạng thái đang phục vụ.
Các thao tác chính:

1. Mở menu Quản lý agent.
2. Với mỗi agent, xem tên, key và nhãn Đang bật hoặc Đã tắt.
3. Chọn một dòng để mở bảng tổng quan cấu hình bên phải.
4. Nhấn Thêm agent để tạo mới.
5. Khi danh sách trống, màn hình gợi ý tạo agent đầu tiên.

Kết quả mong đợi: Người vận hành biết agent nào đang nhận hội thoại.

Ảnh 14: Danh sách agent

8.25.2. Xem cấu hình đang áp dụng
Mục đích: Đọc cấu hình hiện tại mà không sửa nhầm.
Các bước thực hiện:

1. Chọn agent.
2. Đọc lần lượt các nhóm: mô hình, tìm kiếm, prompt và phong cách, hành vi, phạm vi, FAQ và ghi nhớ.
3. Các trường trống nghĩa là agent đang dùng giá trị mặc định của hệ thống cho mục đó.

Kết quả mong đợi: Người vận hành đối chiếu được hành vi thực tế với cấu hình đã lưu.

Ảnh 15: Bảng chi tiết agent

8.25.3. Tạo agent
Mục đích: Dựng một agent mới cho một nghiệp vụ, ví dụ tư vấn sản phẩm hoặc giải đáp quy định.
Các bước thực hiện:

1. Nhấn Thêm agent.
2. Ở Thông tin cơ bản, nhập Key và Tên agent. Key là mã định danh, không đổi sau khi tạo. Bật Đang bật nếu agent được phép nhận hội thoại ngay.
3. Ở Mô hình LLM:
   - Độ sáng tạo: số càng cao, câu trả lời càng biến thiên. Giá trị thường dùng khoảng 0,7.
   - Độ dài phản hồi tối đa: trần độ dài một câu trả lời.
4. Ở Thiết lập tìm kiếm thông minh:
   - Chế độ: hybrid (cân bằng), local, global, naive, mix hoặc bypass.
   - Số chunk tối đa: lượng đoạn tri thức lấy ra mỗi lần hỏi.
   - Giới hạn lấy từ Qdrant và Số kết quả rerank tối đa: độ rộng vòng tìm rồi vòng xếp hạng lại.
   - Bật rerank, Bật LightRAG, Dedupe theo nguồn khi muốn xếp hạng lại kết quả, dùng đồ thị tri thức, và gom trùng cùng một nguồn.
5. Ở Prompt và phong cách:
   - System prompt: vai trò và quy tắc trả lời.
   - Style preset: consultative, natural, friendly, professional, concise hoặc premium.
   - Bật mẫu RAG nếu cần chèn ngữ cảnh đã tìm được. Mẫu dùng `{context}` cho đoạn tri thức và `{question}` cho câu khách hỏi.
   - Hướng dẫn tùy chỉnh: bổ sung giọng văn ngoài preset.
6. Ở Hành vi và phạm vi:
   - Giới hạn request/phút và Người dùng đồng thời.
   - Viết lại truy vấn: agent diễn đạt lại câu khách trước khi tìm.
   - Phạm vi nghiệp vụ và Quy định phạm vi: mô tả việc agent được phép hỗ trợ.
   - Thông báo từ chối: câu khách thấy khi hỏi ngoài phạm vi.
   - Cho phép small talk nếu agent được chào hỏi xã giao.
7. Ở FAQ và memory:
   - Bật FAQ, ngưỡng tương đồng và số ứng viên FAQ tối đa.
   - Bật memory, Tư vấn bán hàng.
   - Trường liên hệ bắt buộc: chọn name, phone, email, company, address hoặc gõ thêm trường rồi nhấn Enter.
   - Gợi ý dịch vụ: mỗi mục cách nhau bởi dấu phẩy.
8. Nhấn Tạo agent.

Kết quả mong đợi: Agent xuất hiện trong danh sách với trạng thái đã chọn.

Ảnh 16: Form tạo agent

8.25.4. Cập nhật và xóa agent
Mục đích: Chỉnh hành vi đang chạy hoặc ngừng một agent không còn dùng.
Các bước thực hiện:

1. Mở agent từ danh sách.
2. Sửa các mục cần đổi. Key không sửa được.
3. Nhấn Cập nhật.
4. Dùng Đặt lại form nếu muốn bỏ các sửa chưa lưu và quay về giá trị đang mở.
5. Để gỡ agent, nhấn Xóa và xác nhận.
6. Nhấn Quay lại danh sách khi xong.

Kết quả mong đợi: Cấu hình mới có hiệu lực với các hội thoại sau thời điểm lưu. Agent đã tắt hiển thị Đã tắt và không nhận hội thoại mới.

Ảnh 17: Cập nhật agent

---

8.26. Thử nghiệm Agent

8.26.1. Hỏi thử trước khi phát hành
Mục đích: Kiểm tra câu trả lời của một agent bằng hội thoại thật, ngay trên giao diện quản trị.
Các bước thực hiện:

1. Mở menu Thử nghiệm Agent.
2. Chọn agent ở danh sách phía trên. Agent đang bật có nhãn Sẵn sàng. Agent tắt có nhãn Đang tắt.
3. Nhập câu hỏi vào ô Nhập tin nhắn.
4. Nhấn nút gửi hoặc dùng Enter để gửi.
5. Chờ trạng thái Đang tư duy. Câu trả lời hiện dần trong khung chat.
6. Chèn biểu tượng cảm xúc nếu cần mô phỏng cách khách nhắn.
7. Đính kèm tệp khi kịch bản thử có file kèm theo.
8. Nhấn Làm mới hội thoại để xóa phiên thử và bắt đầu câu chuyện mới.

Kết quả mong đợi: Câu trả lời bám FAQ hoặc tài liệu đã nạp. Nếu agent hỏi lại, đó là bước làm rõ khi câu còn mơ hồ. Nếu agent từ chối, đối chiếu Thông báo từ chối và Quy định phạm vi.

Ảnh 18: Màn hình thử nghiệm agent

8.26.2. Cách đọc kết quả thử
Mục đích: Biết phải sửa chỗ nào khi câu trả lời chưa đạt.
Các bước thực hiện:

1. Nếu câu lẽ ra phải khớp FAQ mà agent trả lời lan man, kiểm tra FAQ đã bật, câu hỏi tương đương, và ngưỡng tương đồng trên agent.
2. Nếu thiếu sự kiện vừa đăng trên website hoặc trong tệp, kiểm tra trạng thái tài liệu đã Sẵn sàng và job web đã hoàn tất.
3. Nếu agent trả lời chủ đề không được phép, siết Quy định phạm vi và Thông báo từ chối.
4. Nếu agent không xin tên hoặc số điện thoại, kiểm tra Trường liên hệ bắt buộc và Tư vấn bán hàng.
5. Hỏi lại cùng một câu sau khi lưu cấu hình để xác nhận thay đổi.

Kết quả mong đợi: Mỗi lỗi thử gắn được với một màn hình cấu hình cụ thể.

Ảnh 19: Đối chiếu câu trả lời thử với nguồn tri thức

---

8.27. Khách tiềm năng do agent ghi nhận

8.27.1. Danh sách lead
Mục đích: Xem khách đã để lại thông tin trong hội thoại với agent và chuyển cho nhân viên xử lý.
Các thao tác chính:

1. Mở màn hình khách tiềm năng của agent.
2. Chọn agent nếu tài khoản được xem nhiều agent. Tài khoản đã gắn một agent sẽ mở đúng agent đó.
3. Lọc trạng thái: Tất cả, Mới, Đã liên hệ, Đã đóng.
4. Bật hoặc tắt cột: Số điện thoại, Kênh, Nhu cầu, Stage, Trạng thái, Ngày tạo.
5. Đọc kênh ghi nhận, ví dụ Web, Webchat, Preview, Facebook, Messenger.

Kết quả mong đợi: Danh sách chỉ còn lead của agent và trạng thái đã chọn.

Ảnh 20: Danh sách khách tiềm năng

8.27.2. Liên hệ và cập nhật trạng thái
Mục đích: Gọi khách và đánh dấu tiến độ xử lý.
Các bước thực hiện:

1. Trên dòng lead có số điện thoại, nhấn Liên hệ khi tổng đài web đã sẵn sàng.
2. Mở menu hành động của dòng.
3. Chọn trạng thái mới: Mới, Đã liên hệ hoặc Đã đóng.
4. Kiểm tra nhãn trạng thái trên dòng vừa cập nhật.

Kết quả mong đợi: Trạng thái được lưu. Nút gọi không bấm được khi chưa có số hoặc tổng đài web chưa sẵn sàng.

Ảnh 21: Cập nhật trạng thái lead và gọi điện

---

8.28. Phạm vi và lưu ý khi bàn giao

8.28.1. Những việc người vận hành tự làm
Các thao tác chính:

- Nạp và gỡ tài liệu.
- Soạn, sửa, tắt và xóa FAQ.
- Chạy thử rồi đưa một website vào hàng thu thập.
- Tạo, sửa, tắt và xóa agent.
- Hỏi thử trên màn Thử nghiệm Agent.
- Cập nhật trạng thái khách tiềm năng khi màn hình lead được mở.

  8.28.2. Những việc không nằm ở giao diện này
  Các thao tác chính:

- Cấp tài khoản, gán đồ thị tri thức và phân quyền vẫn thực hiện ở phần quản trị người dùng của nền tảng.
- Hội thoại khách trên kênh chat đa kênh vẫn xử lý ở menu Trò chuyện. Màn Thử nghiệm Agent không thay thế màn hình agent chăm sóc khách hàng.
- Không có màn hình giải quyết xung đột nội dung giữa hai nguồn tri thức.
- Không có mục Lịch sử hệ thống trên menu.

Kết quả mong đợi: Biên bản bàn giao tách được việc cấu hình chatbot khỏi việc vận hành hội thoại và phân quyền.

Ảnh 22: Vị trí AI Agent so với menu Trò chuyện
