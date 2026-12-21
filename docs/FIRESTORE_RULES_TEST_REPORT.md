# Báo cáo Rules Firestore (DRAFT_firestore.rules — V2.0)

- **File nháp**: `DRAFT_firestore.rules` (file `/firestore.rules` đang chạy live **KHÔNG** bị ghi đè).
- **Nhóm collection bổ sung ở Section 18**:
  - `ecosystemProducts`, `integrationRegistry`
  - `marketplaceSellers`, `marketplaceListings`
  - `partnerProfiles`, `partnerApplications`, `dealRegistrations`
  - `commissionRules`, `commissionEntries`, `partnerLedger`, `settlementStatements`
  - `automationRules`, `automationExecutions`
- **Kiểm chứng tự động hiện có**:
  - ESLint syntax check (`npx eslint DRAFT_firestore.rules`).
  - Unit test kiểm tra đầy đủ rule và khóa `partnerLedger` (`tests/v20-mega08.test.ts`).
- **Hạn chế / Bước cần thực hiện tiếp**:
  - Chưa chạy kiểm thử tương tác trực tiếp bằng **Firebase Firestore Emulator** trong container hiện tại.
  - Chủ sở hữu cần chạy emulator test case Allow/Deny cho Guest, Member, Owner, Partner, Agency, Admin, Super Admin trước khi deploy đè lên live `firestore.rules`.
