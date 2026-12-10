module.exports = {
  isValidString(value) {
    return typeof value === 'string' && value.trim() !== '';
  },

  isValidEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    return typeof email === 'string' && emailRegex.test(email.trim());
  },

  // 8–16 碼，須含大寫、小寫、數字，僅限英數字
  isValidPassword(password) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,16}$/;

    return typeof password === 'string' && passwordRegex.test(password);
  },

  // 正整數 ID，可接受數字或數字字串（如路由參數 '12'）
  isValidId(value) {
    return (
      (typeof value === 'number' || typeof value === 'string') &&
      /^\d+$/.test(String(value).trim()) &&
      Number(value) > 0 &&
      Number.isSafeInteger(Number(value))
    );
  },

  // 0 以上的整數，可接受數字或數字字串
  isValidNonNegativeInt(value) {
    return (
      (typeof value === 'number' || typeof value === 'string') &&
      /^\d+$/.test(String(value).trim()) &&
      Number.isSafeInteger(Number(value))
    );
  },

  // 可被 Date 解析的日期字串（如 ISO 8601：2026-12-20T14:00:00）
  isValidDateString(value) {
    return (
      typeof value === 'string' &&
      value.trim() !== '' &&
      !Number.isNaN(Date.parse(value))
    );
  }
};
