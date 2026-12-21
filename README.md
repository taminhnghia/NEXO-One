# NEXO ONE V1.0

Nền tảng All-in-One kết nối dịch vụ công nghệ số, giải pháp doanh nghiệp, SaaS Marketplace, công cụ miễn phí và cổng vận hành khách hàng / đối tác / nhân sự / quản trị — chạy ngay lập tức ở **Demo Mode** không cần cấu hình API key hay backend bên ngoài.

## Chạy cục bộ
```bash
npm install
npm run dev
```

## Chuyển đổi vai trò (Demo Role Switcher)
Sử dụng nút **Demo Role** nổi ở góc dưới bên phải để chuyển nhanh giữa 12 vai trò RBAC (`org_owner`, `partner`, `sales_executive`, `admin`, `super_admin`, ...) và kiểm tra quyền truy cập từng khu vực:
- `/` — Public Website & Mega Menu
- `/services`, `/marketplace`, `/tools`, `/ai-advisor`, `/solution-builder`, `/domain-search`
- `/account` — Customer Portal (kèm Organization Switcher: ROAR Coffee, ROAR Supply, ...)
- `/partner` — Partner Portal (bắt mã `?ref=CODE`, hoa hồng idempotent, yêu cầu rút tiền)
- `/workspace` — Employee Workspace (CRM, Ticket SLA, Kanban Task, Marketing)
- `/admin` — Admin Console (Executive Dashboard, Orders, Customers, Catalog 120 mục, Coupons, Partners, CMS Draft/Publish, Integrations, Reset Demo Data)
- `/super-admin` — Super Admin Console (Audit Log, Feature Flags, Maintenance Mode)

## Dữ liệu & Đặt lại Demo
Toàn bộ dữ liệu Demo được lưu trên `localStorage` (`nexo_one_db_v1`) qua `LocalDemoRepository` có version/migration. Có thể xuất JSON, nhập JSON, hoặc nhấn **Reset Demo Data** tại `/admin/system`.

## Tài liệu kèm theo
- `docs/ARCHITECTURE.md`
- `docs/BUSINESS_RULES.md`
- `docs/PRODUCTION_READINESS.md`
- `docs/FEATURE_STATUS.md`
- `database/migrations/001_initial_schema.sql`
- `database/policies/rls_policies.sql`
