# 收件匣架設步驟（只要做一次）

收件匣是你自己 Cloudflare 帳號裡的一個小服務。Claude 把整理好的紀錄放進去，你的 App 打開時收走並刪掉；30 天沒收的會自動清掉。

1. **App 產生鑰匙**：設定 → 標題「設定」連點 5 下 → 收件匣 →「產生新鑰匙並複製」。這把是 `APP_KEY`。再按一次產生另一把，當作 `WRITE_KEY`。兩把都先存在密碼管理工具裡。
2. **建立服務**：Cloudflare → Workers & Pages → Create → Worker，名稱例如 `card-inbox`，先 Deploy，再按 Edit code，把 `worker.js` 的內容整份貼上去並 Deploy。
3. **建立儲存空間**：Storage & Databases → KV → 建立一個 namespace，例如 `card-inbox`。
4. **接起來**：回到這個 Worker → Settings
   - Bindings：加 KV namespace，Variable name 填 `INBOX`，選剛剛建立的那個
   - Variables and Secrets：
     - `APP_KEY`、`WRITE_KEY`（類型選 **Secret**）
     - `ALLOW_ORIGIN`（類型選 Text）填 `https://chrisya311.github.io`
5. **App 填網址**：把 Worker 的網址（`https://…workers.dev`）和 `APP_KEY` 填進 App 的收件匣設定，按「儲存並測試」。每台要收的裝置都填一次。
   - `WRITE_KEY` 也可以改放 `WRITE_KEY_HASH`（`WRITE_KEY` 的 SHA-256，十六進位），Cloudflare 上就只有指紋、沒有鑰匙本身
6. **給 Claude 鑰匙**：Claude 會跳出安全的表單，把 `WRITE_KEY` 填進去。**不要把鑰匙貼在對話裡，也不要放進這個公開的專案。**

## 放一筆的格式

`POST /items`，標頭 `Authorization: Bearer <WRITE_KEY>`

```json
{
  "company": "公司名稱",
  "custNo": "客戶代碼（沒有就不要放）",
  "person": { "name": "姓名", "title": "職稱", "mobile": "", "phone": "", "email": "", "address": "" },
  "visit": { "date": "2026-12-26", "type": "拜訪", "content": "討論內容", "next": "下一步" },
  "rates": [{ "item": "（空白 = 基本倍數；產品或型號 = 特別倍數）", "v": 1.18, "d": "2026-12-27" }],
  "follow": "2027-01-05",
  "followTime": "09:00"
}
```

公司和姓名至少要有一個，其他沒提到就不要放。`GET /count`（用 `WRITE_KEY`）可以問還有幾筆沒收。
