# event-reserve-system

活動預約系統，分為後端與前端兩部分：

- `backend/`：Express + TypeORM + PostgreSQL
- `frontend/`：React + Vite

## 環境需求

- Node.js 20.19+ 或 22.12+（Vite 8 需求）
- PostgreSQL，並事先建立一個空資料庫（例如 `event_reserve`）

## 啟動方式

前後端需各開一個終端機分別啟動。

### 1. 後端

```bash
cd backend
npm install
cp .env.example .env    # Windows PowerShell / cmd 可用：copy .env.example .env
```

編輯 `backend/.env`：

```env
PORT=3000
JWT_SECRET=請換成一段夠長的隨機字串
JWT_EXPIRES_DAY=7d
DATABASE_URL=postgresql://postgres:你的密碼@localhost:5432/event_reserve
DATABASE_SSL=false
ADMIN_EMAIL=admin@example.com
ADMIN_NAME=Admin
ADMIN_PASSWORD=Admin1234
```

> `ADMIN_PASSWORD` 須為 8–16 碼英數字，且至少各包含一個大寫、小寫字母與數字，否則 seed 會失敗。

建立資料表、建立管理員並啟動：

```bash
npm run migration:run   # 建立資料表（synchronize 為 false，必須執行）
npm run seed:admin      # 建立管理員帳號（選用）
npm start               # http://localhost:3000
```

> `npm run dev` 使用 nodemon，但 nodemon 未列在依賴中，需先執行 `npm i -D nodemon`。

### 2. 前端

```bash
cd frontend
npm install
cp .env.example .env    # 預設 VITE_API_BASE_URL=http://localhost:3000/api
npm run dev             # 預設 http://localhost:5173
```

## 常見問題

- **「資料庫連線失敗」**：確認 PostgreSQL 已啟動，且 `DATABASE_URL` 的帳號、密碼、資料庫名稱正確，資料庫也已建立。
- **前端呼叫不到 API**：確認後端的 `PORT` 與前端的 `VITE_API_BASE_URL` 一致；修改前端 `.env` 後需重新執行 `npm run dev`。

## 其他指令（backend）

| 指令 | 說明 |
| --- | --- |
| `npm run migration:generate db/migrations/<Name>` | 依 entity 變更產生 migration |
| `npm run migration:run` | 執行 migration |
| `npm run seed:admin` | 建立管理員帳號，若 email 已存在則將其權限設為 ADMIN |
