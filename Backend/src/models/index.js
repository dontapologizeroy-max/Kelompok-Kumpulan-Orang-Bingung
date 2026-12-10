const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Role = require("./Role")(sequelize, DataTypes);
const User = require("./User")(sequelize, DataTypes);
const ComputerType = require("./ComputerType")(sequelize, DataTypes);
const Computer = require("./Computer")(sequelize, DataTypes);
const Customer = require("./Customer")(sequelize, DataTypes);
const Package = require("./Package")(sequelize, DataTypes);
const Session = require("./Session")(sequelize, DataTypes);
const Transaction = require("./Transaction")(sequelize, DataTypes);
const Payment = require("./Payment")(sequelize, DataTypes);
const ActivityLog = require("./ActivityLog")(sequelize, DataTypes);

Role.hasMany(User, { foreignKey: "roleId", as: "users" });
User.belongsTo(Role, { foreignKey: "roleId", as: "role" });
ComputerType.hasMany(Computer, { foreignKey: "typeId", as: "computers" });
Computer.belongsTo(ComputerType, { foreignKey: "typeId", as: "type" });
ComputerType.hasMany(Package, { foreignKey: "typeId", as: "packages" });
Package.belongsTo(ComputerType, { foreignKey: "typeId", as: "type" });
Computer.hasMany(Session, { foreignKey: "computerId", as: "sessions" });
Session.belongsTo(Computer, { foreignKey: "computerId", as: "computer" });
Package.hasMany(Session, { foreignKey: "packageId", as: "sessions" });
Session.belongsTo(Package, { foreignKey: "packageId", as: "package" });
Customer.hasMany(Session, { foreignKey: "customerId", as: "sessions" });
Session.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
User.hasMany(Session, { foreignKey: "operatorId", as: "sessions" });
Session.belongsTo(User, { foreignKey: "operatorId", as: "operator" });
Session.hasOne(Transaction, { foreignKey: "sessionId", as: "transaction" });
Transaction.belongsTo(Session, { foreignKey: "sessionId", as: "session" });
User.hasMany(Transaction, { foreignKey: "operatorId", as: "transactions" });
Transaction.belongsTo(User, { foreignKey: "operatorId", as: "operator" });
Transaction.hasMany(Payment, { foreignKey: "transactionId", as: "payments" });
Payment.belongsTo(Transaction, { foreignKey: "transactionId", as: "transaction" });
User.hasMany(Payment, { foreignKey: "operatorId", as: "payments" });
Payment.belongsTo(User, { foreignKey: "operatorId", as: "operator" });
User.hasMany(ActivityLog, { foreignKey: "userId", as: "activityLogs" });
ActivityLog.belongsTo(User, { foreignKey: "userId", as: "user" });

module.exports = {
  ActivityLog,
  Computer,
  ComputerType,
  Customer,
  Package,
  Payment,
  Role,
  Session,
  Transaction,
  User,
  sequelize
};
