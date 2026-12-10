module.exports = {
  // 通用
  VALIDATION_ERROR: '欄位未填寫正確', // 400
  // Auth
  EMAIL_TAKEN: '此 Email 已註冊，請直接登入或改用其他 Email', // 409
  INVALID_CREDENTIALS: '使用者不存在或密碼輸入錯誤', // 401
  UNAUTHORIZED: '請先登入', // 401
  FORBIDDEN: '沒有權限執行此操作', // 403
  // 後台活動管理
  EVENT_NOT_FOUND: '找不到此活動', // 404
  CATEGORY_NOT_FOUND: '找不到指定的分類', // 400
  TAG_NOT_FOUND: '部分標籤不存在，請重新選擇', // 400
  CAPACITY_BELOW_REGISTERED: '名額不可少於目前已報名人數', // 409
  EVENT_HAS_REGISTRATIONS: '此活動已有報名紀錄，無法刪除，請改為下架' // 409
};
