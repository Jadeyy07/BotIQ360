const { Sequelize, DataTypes } = require('sequelize');
const { dbUrl } = require('./config');
let sequelize;
if (dbUrl) {
  sequelize = new Sequelize(dbUrl, { logging: false });
} else {
  sequelize = new Sequelize({ dialect: 'sqlite', storage: './data.sqlite', logging: false });
}
const Robot = sequelize.define('Robot', { id: { type: DataTypes.STRING, primaryKey: true }, name: { type: DataTypes.STRING }, meta: { type: DataTypes.JSON, allowNull: true }});
const Telemetry = sequelize.define('Telemetry', { id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, robotId: { type: DataTypes.STRING, allowNull: false }, battery: { type: DataTypes.FLOAT, allowNull: false }, sensors: { type: DataTypes.JSON, allowNull: false }, receivedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }});
const Evaluation = sequelize.define('Evaluation', { id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, robotId: { type: DataTypes.STRING, allowNull: false }, score: { type: DataTypes.FLOAT, allowNull: false }, grade: { type: DataTypes.STRING }, details: { type: DataTypes.JSON }, createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }});
Robot.hasMany(Telemetry, { foreignKey: 'robotId' });
Robot.hasMany(Evaluation, { foreignKey: 'robotId' });
module.exports = { sequelize, Robot, Telemetry, Evaluation };
