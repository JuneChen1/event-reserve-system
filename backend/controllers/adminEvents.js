const { In } = require('typeorm');
const { dataSource } = require('../db/data-source');
const appError = require('../utils/appError');
const {
  isValidString,
  isValidId,
  isValidNonNegativeInt,
  isValidDateString
} = require('../utils/validUtils');

const EVENT_STATUSES = ['draft', 'published', 'closed'];
const REGISTRATION_STATUSES = ['confirmed', 'cancelled'];
const REGISTRATION_STATUS_LABELS = { confirmed: '已報名', cancelled: '已取消' };

function validationError(message) {
  return appError('VALIDATION_ERROR', 400, { message });
}

function formatEvent(event) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    start_time: event.start_time,
    end_time: event.end_time,
    capacity: event.capacity,
    registered_count: event.registered_count,
    remaining: Math.max(event.capacity - event.registered_count, 0),
    status: event.status,
    created_by: event.created_by,
    created_at: event.created_at,
    updated_at: event.updated_at,
    category: event.category
      ? { id: event.category.id, name: event.category.name }
      : null,
    tags: (event.tags ?? []).map((tag) => ({ id: tag.id, name: tag.name }))
  };
}

// 驗證新增 / 編輯活動的 body
// 回傳 { message } 表示驗證失敗；回傳 { data } 為整理後的欄位
function parseEventBody(body) {
  const {
    title,
    description,
    location,
    start_time,
    end_time,
    capacity,
    category_id,
    tag_ids,
    status
  } = body ?? {};

  if (!isValidString(title) || title.trim().length > 200) {
    return { message: '活動名稱為必填，且不可超過 200 字' };
  }
  if (description != null && typeof description !== 'string') {
    return { message: '活動介紹格式錯誤' };
  }
  if (
    location != null &&
    (typeof location !== 'string' || location.trim().length > 255)
  ) {
    return { message: '活動地點不可超過 255 字' };
  }
  if (!isValidDateString(start_time) || !isValidDateString(end_time)) {
    return { message: '請填寫正確的活動開始與結束時間' };
  }
  const startTime = new Date(start_time);
  const endTime = new Date(end_time);
  if (endTime <= startTime) {
    return { message: '活動結束時間必須晚於開始時間' };
  }
  if (!isValidNonNegativeInt(capacity)) {
    return { message: '名額上限必須是 0 以上的整數' };
  }
  if (category_id != null && !isValidId(category_id)) {
    return { message: '分類格式錯誤' };
  }
  if (
    tag_ids != null &&
    (!Array.isArray(tag_ids) || !tag_ids.every((id) => isValidId(id)))
  ) {
    return { message: '標籤格式錯誤' };
  }
  if (status != null && !EVENT_STATUSES.includes(status)) {
    return { message: '活動狀態只能是 draft、published 或 closed' };
  }

  return {
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      location: location?.trim() || null,
      start_time: startTime,
      end_time: endTime,
      capacity: Number(capacity),
      categoryId: category_id != null ? Number(category_id) : null,
      tagIds: tag_ids ? [...new Set(tag_ids.map(Number))] : [],
      status: status ?? undefined
    }
  };
}

// 確認分類與標籤都存在，回傳對應的 entity
async function findCategoryAndTags(manager, categoryId, tagIds) {
  let category = null;
  if (categoryId != null) {
    category = await manager
      .getRepository('Category')
      .findOneBy({ id: categoryId });
    if (!category) throw appError('CATEGORY_NOT_FOUND', 400);
  }

  let tags = [];
  if (tagIds.length > 0) {
    tags = await manager.getRepository('Tag').findBy({ id: In(tagIds) });
    if (tags.length !== tagIds.length) throw appError('TAG_NOT_FOUND', 400);
  }

  return { category, tags };
}

async function findEventWithRelations(manager, id) {
  return manager.getRepository('Event').findOne({
    where: { id },
    relations: { category: true, tags: true }
  });
}

function parseIdParam(value) {
  return isValidId(value) ? Number(value) : null;
}

// 報名名冊查詢（查看與匯出共用）
async function loadRoster(req) {
  const eventId = parseIdParam(req.params.id);
  if (!eventId) throw validationError('活動 ID 格式錯誤');

  const { status } = req.query;
  if (status != null && !REGISTRATION_STATUSES.includes(status)) {
    throw validationError('報名狀態只能是 confirmed 或 cancelled');
  }

  const event = await dataSource
    .getRepository('Event')
    .findOneBy({ id: eventId });
  if (!event) throw appError('EVENT_NOT_FOUND', 404);

  const where = { event_id: eventId };
  if (status) where.status = status;

  const registrations = await dataSource.getRepository('Registration').find({
    where,
    relations: { user: true },
    order: { created_at: 'ASC', id: 'ASC' }
  });

  return {
    event,
    registrations: registrations.map((registration) => ({
      id: registration.id,
      status: registration.status,
      note: registration.note,
      created_at: registration.created_at,
      cancelled_at: registration.cancelled_at,
      user: {
        id: registration.user.id,
        name: registration.user.name,
        email: registration.user.email
      }
    }))
  };
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function toCsvCell(value) {
  let text = value == null ? '' : String(value);
  // 避免 Excel 把使用者輸入的 =、+、-、@ 開頭內容當成公式執行
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const adminEventsController = {
  // GET /api/admin/events?status=draft|published|closed
  async getEvents(req, res, next) {
    const { status } = req.query;
    if (status != null && !EVENT_STATUSES.includes(status)) {
      return next(
        validationError('活動狀態只能是 draft、published 或 closed')
      );
    }

    try {
      const events = await dataSource.getRepository('Event').find({
        where: status ? { status } : {},
        relations: { category: true, tags: true },
        order: { start_time: 'DESC', id: 'DESC' }
      });

      res.status(200).json({
        success: true,
        data: { events: events.map(formatEvent) }
      });
    } catch (error) {
      next(error);
    }
  },

  // GET /api/admin/events/:id
  async getEvent(req, res, next) {
    const eventId = parseIdParam(req.params.id);
    if (!eventId) return next(validationError('活動 ID 格式錯誤'));

    try {
      const event = await findEventWithRelations(dataSource.manager, eventId);
      if (!event) return next(appError('EVENT_NOT_FOUND', 404));

      res.status(200).json({
        success: true,
        data: { event: formatEvent(event) }
      });
    } catch (error) {
      next(error);
    }
  },

  // POST /api/admin/events
  async createEvent(req, res, next) {
    const parsed = parseEventBody(req.body);
    if (parsed.message) return next(validationError(parsed.message));

    try {
      const { categoryId, tagIds, ...fields } = parsed.data;
      const { category, tags } = await findCategoryAndTags(
        dataSource.manager,
        categoryId,
        tagIds
      );

      const saved = await dataSource.getRepository('Event').save({
        ...fields,
        category,
        tags,
        created_by: req.user.id
      });

      const event = await findEventWithRelations(dataSource.manager, saved.id);
      res.status(201).json({
        success: true,
        data: { event: formatEvent(event) }
      });
    } catch (error) {
      next(error);
    }
  },

  // PUT /api/admin/events/:id
  // 以表單內容整筆覆蓋（未帶 category_id / tag_ids 視為清空）；未帶 status 則維持原狀態
  async updateEvent(req, res, next) {
    const eventId = parseIdParam(req.params.id);
    if (!eventId) return next(validationError('活動 ID 格式錯誤'));

    const parsed = parseEventBody(req.body);
    if (parsed.message) return next(validationError(parsed.message));

    try {
      const { categoryId, tagIds, status, ...fields } = parsed.data;

      await dataSource.transaction(async (manager) => {
        const eventRepo = manager.getRepository('Event');
        // 鎖住這筆活動，避免修改名額時同時有人報名，導致名額低於報名人數
        const event = await eventRepo.findOne({
          where: { id: eventId },
          lock: { mode: 'pessimistic_write' }
        });
        if (!event) throw appError('EVENT_NOT_FOUND', 404);

        if (fields.capacity < event.registered_count) {
          throw appError('CAPACITY_BELOW_REGISTERED', 409, {
            message: `名額不可少於目前已報名人數（${event.registered_count} 人）`
          });
        }

        const { category, tags } = await findCategoryAndTags(
          manager,
          categoryId,
          tagIds
        );

        await eventRepo.save({
          ...event,
          ...fields,
          status: status ?? event.status,
          category,
          tags
        });
      });

      const event = await findEventWithRelations(dataSource.manager, eventId);
      res.status(200).json({
        success: true,
        data: { event: formatEvent(event) }
      });
    } catch (error) {
      next(error);
    }
  },

  // PATCH /api/admin/events/:id/status  body: { status }
  async updateEventStatus(req, res, next) {
    const eventId = parseIdParam(req.params.id);
    if (!eventId) return next(validationError('活動 ID 格式錯誤'));

    const { status } = req.body ?? {};
    if (!EVENT_STATUSES.includes(status)) {
      return next(
        validationError('活動狀態只能是 draft、published 或 closed')
      );
    }

    try {
      const eventRepo = dataSource.getRepository('Event');
      const event = await eventRepo.findOneBy({ id: eventId });
      if (!event) return next(appError('EVENT_NOT_FOUND', 404));

      await eventRepo.save({ ...event, status });

      const updated = await findEventWithRelations(
        dataSource.manager,
        eventId
      );
      res.status(200).json({
        success: true,
        data: { event: formatEvent(updated) }
      });
    } catch (error) {
      next(error);
    }
  },

  // DELETE /api/admin/events/:id
  // 已有報名紀錄（含已取消）的活動不可刪除，請改用狀態切換為 closed
  async deleteEvent(req, res, next) {
    const eventId = parseIdParam(req.params.id);
    if (!eventId) return next(validationError('活動 ID 格式錯誤'));

    try {
      const eventRepo = dataSource.getRepository('Event');
      const event = await eventRepo.findOneBy({ id: eventId });
      if (!event) return next(appError('EVENT_NOT_FOUND', 404));

      const registrationCount = await dataSource
        .getRepository('Registration')
        .countBy({ event_id: eventId });
      if (registrationCount > 0) {
        return next(appError('EVENT_HAS_REGISTRATIONS', 409));
      }

      await eventRepo.delete({ id: eventId });
      res.status(200).json({ success: true, data: null });
    } catch (error) {
      if ((error.code ?? error.driverError?.code) === '23503') {
        return next(appError('EVENT_HAS_REGISTRATIONS', 409));
      }
      next(error);
    }
  },

  // GET /api/admin/events/:id/registrations?status=confirmed|cancelled
  async getRegistrations(req, res, next) {
    try {
      const { event, registrations } = await loadRoster(req);
      res.status(200).json({
        success: true,
        data: {
          event: {
            id: event.id,
            title: event.title,
            capacity: event.capacity,
            registered_count: event.registered_count
          },
          registrations
        }
      });
    } catch (error) {
      next(error);
    }
  },

  // GET /api/admin/events/:id/registrations/export?status=confirmed|cancelled
  async exportRegistrations(req, res, next) {
    try {
      const { event, registrations } = await loadRoster(req);

      const header = [
        '報名編號',
        '姓名',
        'Email',
        '狀態',
        '備註',
        '報名時間',
        '取消時間'
      ];
      const rows = registrations.map((registration) => [
        registration.id,
        registration.user.name,
        registration.user.email,
        REGISTRATION_STATUS_LABELS[registration.status] ?? registration.status,
        registration.note,
        formatDateTime(registration.created_at),
        formatDateTime(registration.cancelled_at)
      ]);
      const csv = [header, ...rows]
        .map((row) => row.map(toCsvCell).join(','))
        .join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="event-${event.id}-registrations.csv"`
      );
      // 開頭加 BOM，Excel 開啟中文才不會亂碼
      res.status(200).send(`﻿${csv}`);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = adminEventsController;
