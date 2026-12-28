import { DataTypes, UniqueConstraintError } from "sequelize";
import { ConferenceEntityNotFoundError, RegistrationExistsError } from "./errors.js";

const id = () => ({ type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true });
const required = (type) => ({ type, allowNull: false });

export function defineConferenceModel(sequelize) {
  const Conference = sequelize.define("Conference", {
    id: id(),
    slug: { ...required(DataTypes.STRING), unique: true },
  });

  const Session = sequelize.define("Session", {
    id: id(),
    title: required(DataTypes.STRING),
    startsAt: required(DataTypes.DATE),
    conferenceId: required(DataTypes.INTEGER),
  });

  const Attendee = sequelize.define("Attendee", {
    id: id(),
    email: { ...required(DataTypes.STRING), unique: true },
  });

  const Registration = sequelize.define(
    "Registration",
    {
      id: id(),
      sessionId: required(DataTypes.INTEGER),
      attendeeId: required(DataTypes.INTEGER),
      ticketType: {
        ...required(DataTypes.STRING),
        validate: { isIn: [["standard", "student", "speaker"]] },
      },
      registeredAt: { ...required(DataTypes.DATE), defaultValue: DataTypes.NOW },
    },
    { indexes: [{ unique: true, fields: ["sessionId", "attendeeId"] }] },
  );

  const sessionKey = { name: "sessionId", allowNull: false };
  const attendeeKey = { name: "attendeeId", allowNull: false };
  const conferenceKey = { name: "conferenceId", allowNull: false };

  Conference.hasMany(Session, { as: "sessions", foreignKey: conferenceKey, onDelete: "CASCADE" });
  Session.belongsTo(Conference, { as: "conference", foreignKey: conferenceKey, onDelete: "CASCADE" });

  Session.belongsToMany(Attendee, {
    through: Registration,
    as: "attendees",
    foreignKey: "sessionId",
    otherKey: "attendeeId",
  });
  Attendee.belongsToMany(Session, {
    through: Registration,
    as: "sessions",
    foreignKey: "attendeeId",
    otherKey: "sessionId",
  });

  Session.hasMany(Registration, { foreignKey: sessionKey, onDelete: "CASCADE" });
  Attendee.hasMany(Registration, { foreignKey: attendeeKey, onDelete: "CASCADE" });

  return { Conference, Session, Attendee, Registration };
}

export async function listSessionsWithRegistrations({ Session, Attendee }, { conferenceId }) {
  return Session.findAll({
    attributes: ["id", "title", "startsAt", "conferenceId"],
    where: { conferenceId },
    include: [
      {
        model: Attendee,
        as: "attendees",
        attributes: ["id", "email"],
        through: { attributes: ["ticketType", "registeredAt"] },
      },
    ],
    order: [
      ["startsAt", "ASC"],
      ["id", "ASC"],
      [{ model: Attendee, as: "attendees" }, "id", "ASC"],
    ],
  });
}

export async function registerAttendee(models, { sessionId, attendeeId, ticketType }) {
  const session = await models.Session.findByPk(sessionId);
  if (!session) throw new ConferenceEntityNotFoundError("session");

  const attendee = await models.Attendee.findByPk(attendeeId);
  if (!attendee) throw new ConferenceEntityNotFoundError("attendee");

  try {
    const registration = await models.Registration.create({
      sessionId: session.id,
      attendeeId: attendee.id,
      ticketType,
    });
    return registration.get({ plain: true });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new RegistrationExistsError();
    throw error;
  }
}