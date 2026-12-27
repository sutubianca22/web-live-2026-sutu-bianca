import { DataTypes } from "sequelize";

export function defineReservation(sequelize) {
  return sequelize.define("Reservation", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { is: /^[A-Z0-9-]{4,16}$/ },
      set(value) {
        this.setDataValue("code", typeof value === "string" ? value.trim() : value);
      },
    },
    guestName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
      set(value) {
        this.setDataValue("guestName", typeof value === "string" ? value.trim() : value);
      },
    },
    seats: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isWholeNumber(value) {
          if (!Number.isInteger(value)) throw new Error("seats trebuie să fie un număr întreg");
        },
        min: 1,
        max: 8,
      },
    },
  });
}