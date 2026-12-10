const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Event',
  tableName: 'events',
  checks: [{ expression: '"capacity" >= 0' }],
  columns: {
    id: {
      primary: true,
      type: 'int',
      generated: 'increment'
    },
    category_id: {
      type: 'int',
      nullable: true
    },
    title: {
      type: 'varchar',
      length: 200,
      nullable: false
    },
    description: {
      type: 'text',
      nullable: true
    },
    location: {
      type: 'varchar',
      length: 255,
      nullable: true
    },
    start_time: {
      type: 'timestamp',
      nullable: false
    },
    end_time: {
      type: 'timestamp',
      nullable: false
    },
    capacity: {
      type: 'int',
      nullable: false
    },
    registered_count: {
      type: 'int',
      nullable: false,
      default: 0
    },
    status: {
      type: 'varchar',
      length: 20,
      nullable: false,
      default: 'published'
    },
    created_by: {
      type: 'uuid',
      nullable: true
    },
    created_at: {
      type: 'timestamp',
      createDate: true
    },
    updated_at: {
      type: 'timestamp',
      updateDate: true
    }
  },
  relations: {
    category: {
      target: 'Category',
      type: 'many-to-one',
      joinColumn: { name: 'category_id' }
    },
    creator: {
      target: 'User',
      type: 'many-to-one',
      joinColumn: { name: 'created_by' }
    },
    tags: {
      target: 'Tag',
      type: 'many-to-many',
      joinTable: {
        name: 'event_tags',
        joinColumn: { name: 'event_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' }
      }
    }
  }
});
