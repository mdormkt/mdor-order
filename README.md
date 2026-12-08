# Mdor 加盟訂貨系統

美迪兒加盟經銷的線上訂貨系統。

- 店家前台：`index.html`（LINE 登入、下單、回報匯款、查訂單）
- 總部後台：`admin.html`
- 後端：`apps-script/Code.gs`，貼在 mdor.mkt@gmail.com 的 Google 試算表「Mdor 訂貨系統資料庫」的 Apps Script 裡
- 設定：`config.js`（API 網址、LIFF ID）

資料（訂單、帳號、商品）都存在 Google 試算表，這個儲存庫只放網頁程式，不放任何個人資料或密碼。
