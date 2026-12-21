# NEXO ONE V1.1 — Business Operations & Partner Network

Nền tảng All-in-One kết nối dịch vụ công nghệ số, giải pháp doanh nghiệp, SaaS Marketplace, 30 công cụ miễn phí, mạng lưới đối tác bán hàng & triển khai dịch vụ (PT01–PT15), và cổng vận hành khách hàng / đối tác / nhân sự / quản trị — chạy ngay lập tức ở **Demo Mode** không cần API key hay backend bên ngoài.

## Chạy cục bộ & Kiểm thử
```bash
npm install
npm run dev
npm run typecheck
npm run test:run
npm run build
```

## Chuyển đổi vai trò (Demo Role Switcher)
Sử dụng nút **Demo Role** nổi ở góc dưới bên phải để chuyển nhanh giữa 12 vai trò RBAC (`org_owner`, `partner`, `sales_executive`, `admin`, `super_admin`, ...) và kiểm tra quyền truy cập từng khu vực:
- `/` — Public Website & Mega Menu
- `/services`, `/marketplace`, `/tools` (30 công cụ + QR chuẩn ISO PNG/SVG), `/ai-advisor`, `/solution-builder`, `/domain-search`
- `/partners`, `/partners/register`, `/experts`, `/agencies`, `/service-providers`, `/p/:partnerSlug` — Trung tâm Đối tác, Danh bạ Chuyên gia & Mini Store
- `/account` — Customer Portal (kèm Organization Switcher cách ly nghiêm ngặt, Renewal Center)
- `/partner` — Partner Portal (bắt mã `?ref=CODE`, Lead Registration, Ví 6 trạng thái & Sổ cái bất biến, Job Board, Work Orders, Mini Store, Academy, Sales Kit)
- `/workspace` — Employee Workspace (CRM, Ticket SLA, Kanban Task, Marketing)
- `/admin` — Admin Console (Executive Dashboard, Orders 40/30/20/10, Partner Network, Commission Simulator, Matching Engine, Dual Acceptance, Suppliers & Profitability, Reset Demo Data)
- `/super-admin` — Super Admin Console (Audit Log, Feature Flags, Maintenance Mode)

## Dữ liệu, Migration & Đặt lại Demo
Toàn bộ dữ liệu Demo được lưu trên `localStorage` (`nexo_one_db_v1`) qua `LocalDemoRepository` (`SCHEMA_VERSION = 2`). Khi nâng cấp từ V1.0, bản sao lưu gốc được tự động lưu vào `nexo_one_db_v1_backup_before_v2`. Có thể xuất/nhập JSON hoặc nhấn **Reset Demo Data** tại `/admin/system`.

## Tài liệu kèm theo
- `CHANGELOG.md`
- `docs/V1.1_AUDIT.md`
- `docs/ARCHITECTURE.md`
- `docs/BUSINESS_RULES.md`
- `docs/BUSINESS_WORKFLOWS.md`
- `docs/PARTNER_NETWORK.md`
- `docs/PARTNER_ROLES.md`
- `docs/COMMISSION_ENGINE.md`
- `docs/SETTLEMENT_RULES.md`
- `docs/SERVICE_DELIVERY.md`
- `docs/SUPPLIER_MANAGEMENT.md`
- `docs/DATABASE.md`
- `docs/TEST_SCENARIOS.md`
- `docs/FEATURE_STATUS.md`
- `docs/PRODUCTION_READINESS.md`
- `database/migrations/001_initial_schema.sql`
- `database/migrations/002_v11_partner_network.sql`
- `database/policies/rls_policies.sql`
