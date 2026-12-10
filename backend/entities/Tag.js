const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Tag',
  tableName: 'tags',
  columns: {
    id: {
      primary: true,
      type: 'int',
      generated: 'increment'
    },
    name: {
      type: 'varchar',
      length: 50,
      unique: true,
      nullable: false
    }
  }
});
