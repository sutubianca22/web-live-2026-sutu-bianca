import { DataTypes, Sequelize } from "sequelize";

export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };
  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

export function createNoteStore({ storage, logging = false }) {
  const sequelize = new Sequelize({ dialect: "sqlite", storage, logging });

  const Note = sequelize.define("Note", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
      set(value) {
        this.setDataValue("title", typeof value === "string" ? value.trim() : value);
      },
    },
    body: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    archived: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  });

  const toPlain = (note) => (note ? note.get({ plain: true }) : null);

  return {
    Note,

    async initialize({ reset = false, seed = [] } = {}) {
      await sequelize.sync({ force: reset === true });
      if ((await Note.count()) === 0) {
        await Note.bulkCreate(seed.map((item) => ({ ...item })), { validate: true });
      }
    },

    async list() {
      const notes = await Note.findAll({ order: [["id", "ASC"]] });
      return notes.map(toPlain);
    },

    async findById(id) {
      return toPlain(await Note.findByPk(id));
    },

    async create({ title, body = "", archived = false }) {
      return toPlain(await Note.create({ title, body, archived }));
    },

    async update(id, changes) {
      const note = await Note.findByPk(id);
      if (!note) return null;
      const allowed = ["title", "body", "archived"];
      for (const field of allowed) {
        if (Object.hasOwn(changes, field)) note.set(field, changes[field]);
      }
      await note.save();
      return toPlain(note);
    },

    async remove(id) {
      return (await Note.destroy({ where: { id } })) > 0;
    },

    async close() {
      await sequelize.close();
    },
  };
}