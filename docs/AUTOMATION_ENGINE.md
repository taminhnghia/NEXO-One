# AUTOMATION ENGINE V2.5 (WF001–WF020)

- **Nguồn dữ liệu chuẩn**: `server/services/opsService.ts` (`AUTOMATION_WORKFLOW_TEMPLATES_20`).
- **API**:
  - `GET /api/ops?action=automation_templates` (công khai danh mục 20 mẫu WF001–WF020 + `schedulerStatus`).
  - `GET / POST /api/ops?action=automation` (yêu cầu quyền `automation:manage`, lưu vào `automationRules` và `automationVersions`).
- **Cơ chế an toàn bắt buộc**:
  - Idempotency key chống xử lý lặp.
  - Chặn đệ quy `depth >= maxDepth` (đẩy sang `DEAD_LETTER`).
  - Retry giới hạn (`maxRetries`), quá số lần tạo task `DEAD_LETTER`.
  - **Khóa Pre-Commercial**: Các mẫu yêu cầu kênh ngoài (`WF008`, `WF013`, `WF015`) và quyết toán tài chính (`WF016`, `WF017`) luôn trả `SKIPPED` / `409 POLICY_LOCKED`.
- **Trạng thái Scheduler**: `not_configured` (chưa kết nối cron thực tế nên các tác vụ theo lịch T-30/T-7/24h không tự chạy ngầm).
