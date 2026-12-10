const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Registration',
  tableName: 'registrations',
  columns: {
    id: {
      primary: true,
      type: 'int',
      generated: 'increment'
    },
    user_id: {
      type: 'uuid',
      nullable: false
    },
    event_id: {
      type: 'int',
      nullable: false
    },
    status: {
      type: 'varchar',
      length: 20,
      nullable: false,
      default: 'confirmed'
    },
    note: {
      type: 'text',
      nullable: true
    },
    created_at: {
      type: 'timestamp',
      createDate: true
    },
    cancelled_at: {
      type: 'timestamp',
      nullable: true
    }
  },
  relations: {
    user: {
      target: 'User',
      type: 'many-to-one',
      joinColumn: { name: 'user_id' }
    },
    event: {
      target: 'Event',
      type: 'many-to-one',
      joinColumn: { name: 'event_id' }
    }
  }
});
