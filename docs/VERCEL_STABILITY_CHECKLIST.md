# Checklist Ổn định Vercel Hobby

- **Tổng số Serverless Functions trong `/api/`**: **11 / 12** (đạt giới hạn gói Hobby).
  1. `api/ai/recommend.ts`
  2. `api/auth/callback.ts`
  3. `api/auth/facebook.ts` (đã hợp nhất `status`, `url`, `logout` qua `vercel.json` rewrites)
  4. `api/config/public.ts`
  5. `api/contact.ts`
  6. `api/domain-check.ts` (giữ nguyên tra cứu RDAP/DoH live)
  7. `api/health.ts`
  8. `api/leads.ts`
  9. `api/orders.ts`
  10. `api/quotes.ts`
  11. `api/tickets.ts`
- **Không thêm file mới vào `/api/`** khi chưa gộp route hoặc nâng gói Vercel.
- **Bảo vệ Pre-Commercial**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `noindex, nofollow`.
- **Lưu ý triển khai**: Kiểm thử trong phiên này chạy trên local dev server (port 3000), **chưa xác nhận deploy live** lên `https://nexo-one-drab.vercel.app/`.
