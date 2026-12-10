const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { randomBytes } = require("node:crypto");
const { GraphQLError, Kind, GraphQLScalarType } = require("graphql");
const { Op, UniqueConstraintError, ForeignKeyConstraintError } = require("sequelize");
const {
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
} = require("../../models");
const { requireAuth, requireRole } = require("../../middlewares/roleGuard");
const { badRequest, conflict, notFound, parseId } = require("../utils");

const sessionStatuses = ["AKTIF", "SELESAI", "DIBATALKAN"];
const computerTypeNames = ["REGULER", "VIP", "VVIP"];
const computerStatuses = ["TERSEDIA", "DIGUNAKAN", "MAINTENANCE", "OFFLINE"];
const paymentMethods = ["TUNAI", "QRIS", "TRANSFER"];
const roleInclude = () => ({ model: Role, as: "role" });
const computerInclude = () => ({
  model: Computer,
  as: "computer",
  include: [{ model: ComputerType, as: "type" }]
});
const packageInclude = () => ({
  model: Package,
  as: "package",
  include: [{ model: ComputerType, as: "type" }]
});
const customerInclude = () => ({ model: Customer, as: "customer" });
const operatorInclude = () => ({
  model: User,
  as: "operator",
  include: [roleInclude()]
});

function cleanRequired(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw badRequest(`${label} is required.`);
  }
  return value.trim();
}

function cleanOptional(value, label = "Value", maxLength = Infinity) {
  const cleaned = typeof value === "string" ? value.trim() || null : value ?? null;
  if (typeof cleaned === "string" && cleaned.length > maxLength) {
    throw badRequest(`${label} cannot exceed ${maxLength} characters.`);
  }
  return cleaned;
}

function validateStatus(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw badRequest(`${label} must be one of: ${allowed.join(", ")}.`);
  }
  return value;
}

function validatePrice(value, label = "Price", allowZero = true) {
  const price = Number(value);
  if (
    !Number.isFinite(price) ||
    price < 0 ||
    price > 9999999999.99 ||
    (!allowZero && price === 0)
  ) {
    throw badRequest(
      `${label} must be ${allowZero ? "between zero" : "greater than zero"} and at most 9999999999.99.`
    );
  }
  return Math.round(price * 100) / 100;
}

function makeToken(user) {
  return jwt.sign({ role: user.role.name, type: "staff" }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || "8h"
  });
}

function generateInvoiceNumber() {
  const suffix = randomBytes(8).toString("hex").toUpperCase();
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `INV-${date}-${suffix}`;
}

async function writeActivity(context, activity, table, referenceId, description, transaction) {
  if (!context.user) {
    return;
  }
  await ActivityLog.create(
    {
      userId: context.user.id,
      activity,
      referenceTable: table,
      referenceId: referenceId == null ? null : String(referenceId),
      description: description || null,
      ipAddress: context.ipAddress,
      createdAt: new Date()
    },
    { transaction }
  );
}

function includeSessionAssociations() {
  return [
    computerInclude(),
    packageInclude(),
    customerInclude(),
    operatorInclude()
  ];
}

function includeTransactionAssociations() {
  return [
    {
      model: Session,
      as: "session",
      include: includeSessionAssociations()
    },
    operatorInclude(),
    { model: Payment, as: "payments", include: [operatorInclude()] }
  ];
}

function mapDatabaseError(error) {
  if (error instanceof UniqueConstraintError) {
    return conflict("A record with the same unique value already exists.");
  }
  if (error instanceof ForeignKeyConstraintError) {
    return conflict("This record is referenced by other database records.");
  }
  return error;
}

async function saveAudited(context, activity, table, description, callback) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const record = await callback(transaction);
      await writeActivity(context, activity, table, record.id, description, transaction);
      return record;
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

const DateTime = new GraphQLScalarType({
  name: "DateTime",
  description: "An ISO-8601 date and time.",
  serialize(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new TypeError("DateTime cannot represent an invalid date.");
    }
    return date.toISOString();
  },
  parseValue(value) {
    const date = new Date(value);
    if (typeof value !== "string" || Number.isNaN(date.getTime())) {
      throw new TypeError("DateTime must be a valid ISO-8601 string.");
    }
    return date;
  },
  parseLiteral(ast) {
    if (ast.kind !== Kind.STRING) {
      throw new TypeError("DateTime must be a string.");
    }
    const date = new Date(ast.value);
    if (Number.isNaN(date.getTime())) {
      throw new TypeError("DateTime must be a valid ISO-8601 string.");
    }
    return date;
  }
});

const resolvers = {
  DateTime,
  Query: {
    me: async (_parent, _args, { user }) => {
      requireAuth(user);
      if (user.type !== "staff") {
        return null;
      }
      return User.findByPk(parseId(user.id), { include: [roleInclude()] });
    },
    roles: async (_parent, _args, { user }) => {
      requireAuth(user);
      return Role.findAll({ order: [["id", "ASC"]] });
    },
    users: async (_parent, _args, { user }) => {
      requireRole(user, "ADMIN", "OWNER");
      return User.findAll({ include: [roleInclude()], order: [["id", "ASC"]] });
    },
    computerTypes: async (_parent, _args, { user }) => {
      requireAuth(user);
      return ComputerType.findAll({ order: [["id", "ASC"]] });
    },
    computers: async (_parent, { typeId, status }, { user }) => {
      requireAuth(user);
      const where = {};
      if (typeId != null) where.typeId = parseId(typeId, "typeId");
      if (status != null) where.status = validateStatus(status, computerStatuses, "status");
      return Computer.findAll({
        where,
        include: [{ model: ComputerType, as: "type" }],
        order: [["code", "ASC"]]
      });
    },
    customers: async (_parent, { search }, { user }) => {
      requireAuth(user);
      const term = cleanOptional(search);
      const where = term
        ? { [Op.or]: [
            { name: { [Op.like]: `%${term}%` } },
            { phone: { [Op.like]: `%${term}%` } },
            { memberCode: { [Op.like]: `%${term}%` } }
          ] }
        : {};
      return Customer.findAll({ where, order: [["name", "ASC"]] });
    },
    packages: async (_parent, { typeId, status }, { user }) => {
      requireAuth(user);
      const where = {};
      if (typeId != null) where.typeId = parseId(typeId, "typeId");
      if (status != null) where.status = validateStatus(status, ["AKTIF", "NONAKTIF"], "status");
      return Package.findAll({
        where,
        include: [{ model: ComputerType, as: "type" }],
        order: [["name", "ASC"]]
      });
    },
    sessions: async (_parent, { status, computerId, customerId }, { user }) => {
      requireRole(user, "ADMIN", "OWNER", "OPERATOR", "TEKNISI");
      const where = {};
      if (status != null) where.status = validateStatus(status, sessionStatuses, "status");
      if (computerId != null) where.computerId = parseId(computerId, "computerId");
      if (customerId != null) where.customerId = parseId(customerId, "customerId");
      return Session.findAll({
        where,
        include: includeSessionAssociations(),
        order: [["startTime", "DESC"]]
      });
    },
    transactions: async (_parent, { status }, { user }) => {
      requireRole(user, "ADMIN", "OWNER", "OPERATOR");
      const where = status ? { status: validateStatus(status, ["BELUM_BAYAR", "LUNAS", "DIBATALKAN"], "status") } : {};
      return Transaction.findAll({
        where,
        include: includeTransactionAssociations(),
        order: [["transactionDate", "DESC"]]
      });
    },
    payments: async (_parent, { transactionId }, { user }) => {
      requireRole(user, "ADMIN", "OWNER", "OPERATOR");
      const where = transactionId == null ? {} : { transactionId: parseId(transactionId, "transactionId") };
      return Payment.findAll({
        where,
        include: [
          { model: Transaction, as: "transaction", include: includeTransactionAssociations() },
          operatorInclude()
        ],
        order: [["paymentDate", "DESC"]]
      });
    },
    activityLogs: async (_parent, { limit }, { user }) => {
      requireRole(user, "ADMIN", "OWNER");
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
        throw badRequest("limit must be an integer between 1 and 500.");
      }
      return ActivityLog.findAll({
        include: [{ model: User, as: "user", include: [roleInclude()] }],
        order: [["createdAt", "DESC"]],
        limit
      });
    }
  },
  Mutation: {
    loginStaff: async (_parent, { username, password }) => {
      const cleanUsername = cleanRequired(username, "Username");
      if (typeof password !== "string" || !password) {
        throw badRequest("Password is required.");
      }
      const user = await User.unscoped().findOne({
        where: { username: cleanUsername },
        include: [roleInclude()]
      });
      if (
        !user ||
        user.status !== "AKTIF" ||
        !(await bcrypt.compare(password, user.passwordHash))
      ) {
        throw badRequest("Invalid username or password.");
      }
      return {
        token: makeToken(user),
        user
      };
    },
    createUser: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const username = cleanRequired(input.username, "Username");
      const fullName = cleanRequired(input.fullName, "Full name");
      if (username.length > 50 || fullName.length > 100) {
        throw badRequest("Username or full name exceeds its maximum length.");
      }
      if (typeof input.password !== "string" || input.password.length < 8) {
        throw badRequest("Password must contain at least 8 characters.");
      }
      const roleId = parseId(input.roleId, "roleId");
      if (!(await Role.findByPk(roleId))) throw notFound("Role");
      const user = await saveAudited(context, "CREATE_USER", "users", `Created user ${username}`, async (transaction) =>
        User.create({
          roleId,
          username,
          fullName,
          passwordHash: await bcrypt.hash(input.password, 12),
          status: "AKTIF",
          createdAt: new Date(),
          updatedAt: new Date()
        }, { transaction })
      );
      return User.findByPk(user.id, { include: [roleInclude()] });
    },
    setUserStatus: async (_parent, { id, status }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const userId = parseId(id);
      validateStatus(status, ["AKTIF", "NONAKTIF"], "status");
      const target = await User.findByPk(userId);
      if (!target) throw notFound("User");
      if (String(context.user.id) === String(userId) && status !== "AKTIF") {
        throw badRequest("You cannot deactivate your own account.");
      }
      await saveAudited(context, "UPDATE_USER_STATUS", "users", `Set status to ${status}`, async (transaction) => {
        await target.update({ status, updatedAt: new Date() }, { transaction });
        return target;
      });
      return User.findByPk(userId, { include: [roleInclude()] });
    },
    createComputerType: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const name = validateStatus(
        cleanRequired(input.name, "Computer type name").toUpperCase(),
        computerTypeNames,
        "Computer type name"
      );
      const type = await saveAudited(context, "CREATE_COMPUTER_TYPE", "computer_types", `Created type ${name}`, (transaction) =>
        ComputerType.create({ name, description: cleanOptional(input.description) }, { transaction })
      );
      return type;
    },
    updateComputerType: async (_parent, { id, input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const type = await ComputerType.findByPk(parseId(id));
      if (!type) throw notFound("Computer type");
      const name = validateStatus(
        cleanRequired(input.name, "Computer type name").toUpperCase(),
        computerTypeNames,
        "Computer type name"
      );
      await saveAudited(context, "UPDATE_COMPUTER_TYPE", "computer_types", `Updated type ${name}`, async (transaction) => {
        await type.update({ name, description: cleanOptional(input.description) }, { transaction });
        return type;
      });
      return type;
    },
    deleteComputerType: async (_parent, { id }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const type = await ComputerType.findByPk(parseId(id));
      if (!type) throw notFound("Computer type");
      await saveAudited(context, "DELETE_COMPUTER_TYPE", "computer_types", `Deleted type ${type.name}`, async (transaction) => {
        await type.destroy({ transaction });
        return type;
      });
      return true;
    },
    createComputer: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const typeId = parseId(input.typeId, "typeId");
      if (!(await ComputerType.findByPk(typeId))) throw notFound("Computer type");
      const code = cleanRequired(input.code, "Computer code");
      if (code.length > 20) throw badRequest("Computer code cannot exceed 20 characters.");
      const status = validateStatus(input.status || "TERSEDIA", computerStatuses.filter((item) => item !== "DIGUNAKAN"), "status");
      return saveAudited(context, "CREATE_COMPUTER", "computers", `Created computer ${code}`, (transaction) =>
        Computer.create({
          typeId,
          code,
          specifications: cleanOptional(input.specifications),
          status,
          createdAt: new Date(),
          updatedAt: new Date()
        }, { transaction })
      );
    },
    updateComputer: async (_parent, { id, input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "TEKNISI");
      const computer = await Computer.findByPk(parseId(id));
      if (!computer) throw notFound("Computer");

      const isTechnician = context.user.role === "TEKNISI";
      const typeId = isTechnician ? String(computer.typeId) : parseId(input.typeId, "typeId");
      if (!(await ComputerType.findByPk(typeId))) throw notFound("Computer type");
      const code = isTechnician ? computer.code : cleanRequired(input.code, "Computer code");
      if (code.length > 20) throw badRequest("Computer code cannot exceed 20 characters.");

      const activeSession = await Session.findOne({ where: { computerId: computer.id, status: "AKTIF" } });
      const requestedStatus = input.status || computer.status;
      if (activeSession) {
        if (requestedStatus !== "DIGUNAKAN" || String(typeId) !== String(computer.typeId)) {
          throw conflict("An active computer session prevents this update.");
        }
      } else {
        validateStatus(requestedStatus, computerStatuses.filter((item) => item !== "DIGUNAKAN"), "status");
      }

      await saveAudited(context, "UPDATE_COMPUTER", "computers", `Updated computer ${code}`, async (transaction) => {
        await computer.update({
          typeId,
          code,
          specifications: cleanOptional(input.specifications),
          status: requestedStatus,
          updatedAt: new Date()
        }, { transaction });
        return computer;
      });
      return Computer.findByPk(computer.id, { include: [{ model: ComputerType, as: "type" }] });
    },
    deleteComputer: async (_parent, { id }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const computer = await Computer.findByPk(parseId(id));
      if (!computer) throw notFound("Computer");
      if (await Session.count({ where: { computerId: computer.id, status: "AKTIF" } })) {
        throw conflict("A computer with an active session cannot be deleted.");
      }
      await saveAudited(context, "DELETE_COMPUTER", "computers", `Deleted computer ${computer.code}`, async (transaction) => {
        await computer.destroy({ transaction });
        return computer;
      });
      return true;
    },
    createCustomer: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const name = cleanRequired(input.name, "Customer name");
      if (name.length > 100) throw badRequest("Customer name cannot exceed 100 characters.");
      return saveAudited(context, "CREATE_CUSTOMER", "customers", `Created customer ${name}`, (transaction) =>
        Customer.create({
          name,
          phone: cleanOptional(input.phone, "Phone number", 20),
          memberCode: cleanOptional(input.memberCode, "Member code", 30),
          isMember: input.isMember !== false,
          createdAt: new Date(),
          updatedAt: new Date()
        }, { transaction })
      );
    },
    updateCustomer: async (_parent, { id, input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const customer = await Customer.findByPk(parseId(id));
      if (!customer) throw notFound("Customer");
      const name = cleanRequired(input.name, "Customer name");
      await saveAudited(context, "UPDATE_CUSTOMER", "customers", `Updated customer ${name}`, async (transaction) => {
        await customer.update({
          name,
          phone: cleanOptional(input.phone, "Phone number", 20),
          memberCode: cleanOptional(input.memberCode, "Member code", 30),
          isMember: input.isMember == null ? customer.isMember : input.isMember,
          updatedAt: new Date()
        }, { transaction });
        return customer;
      });
      return customer;
    },
    deleteCustomer: async (_parent, { id }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const customer = await Customer.findByPk(parseId(id));
      if (!customer) throw notFound("Customer");
      await saveAudited(context, "DELETE_CUSTOMER", "customers", `Deleted customer ${customer.name}`, async (transaction) => {
        await customer.destroy({ transaction });
        return customer;
      });
      return true;
    },
    createPackage: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const typeId = parseId(input.typeId, "typeId");
      if (!(await ComputerType.findByPk(typeId))) throw notFound("Computer type");
      const name = cleanRequired(input.name, "Package name");
      const tariffType = cleanRequired(input.tariffType, "Tariff type");
      if (name.length > 60 || tariffType.length > 20) throw badRequest("Package name or tariff type exceeds its maximum length.");
      if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 0) throw badRequest("Duration must be a non-negative integer.");
      const status = validateStatus(input.status || "AKTIF", ["AKTIF", "NONAKTIF"], "status");
      const price = validatePrice(input.price, "Package price", false);
      return saveAudited(context, "CREATE_PACKAGE", "packages", `Created package ${name}`, (transaction) =>
        Package.create({
          typeId, name, tariffType,
          durationMinutes: input.durationMinutes,
          price, status,
          description: cleanOptional(input.description, "Description", 255),
          createdAt: new Date(),
          updatedAt: new Date()
        }, { transaction })
      );
    },
    updatePackage: async (_parent, { id, input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const item = await Package.findByPk(parseId(id));
      if (!item) throw notFound("Package");
      const typeId = parseId(input.typeId, "typeId");
      if (!(await ComputerType.findByPk(typeId))) throw notFound("Computer type");
      const name = cleanRequired(input.name, "Package name");
      const tariffType = cleanRequired(input.tariffType, "Tariff type");
      if (name.length > 60 || tariffType.length > 20) throw badRequest("Package name or tariff type exceeds its maximum length.");
      if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 0) throw badRequest("Duration must be a non-negative integer.");
      const status = validateStatus(input.status || item.status, ["AKTIF", "NONAKTIF"], "status");
      await saveAudited(context, "UPDATE_PACKAGE", "packages", `Updated package ${name}`, async (transaction) => {
        await item.update({
          typeId, name, tariffType,
          durationMinutes: input.durationMinutes,
          price: validatePrice(input.price, "Package price", false),
          status,
          description: cleanOptional(input.description, "Description", 255),
          updatedAt: new Date()
        }, { transaction });
        return item;
      });
      return Package.findByPk(item.id, { include: [{ model: ComputerType, as: "type" }] });
    },
    deletePackage: async (_parent, { id }, context) => {
      requireRole(context.user, "ADMIN", "OWNER");
      const item = await Package.findByPk(parseId(id));
      if (!item) throw notFound("Package");
      await saveAudited(context, "DELETE_PACKAGE", "packages", `Deleted package ${item.name}`, async (transaction) => {
        await item.destroy({ transaction });
        return item;
      });
      return true;
    },
    startSession: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const computerId = parseId(input.computerId, "computerId");
      const newSession = await saveAudited(context, "START_SESSION", "sessions", "Started computer session", async (transaction) => {
        const computer = await Computer.findByPk(computerId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!computer) throw notFound("Computer");
        if (computer.status !== "TERSEDIA") throw conflict("Computer is not available.");

        let packageRecord = null;
        if (input.packageId != null) {
          packageRecord = await Package.findByPk(parseId(input.packageId, "packageId"), {
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          if (!packageRecord || packageRecord.status !== "AKTIF") throw notFound("Active package");
          if (String(packageRecord.typeId) !== String(computer.typeId)) {
            throw badRequest("The selected package does not match the computer type.");
          }
        }

        const price = packageRecord
          ? Number(packageRecord.price)
          : validatePrice(input.priceSnapshot, "Price snapshot", false);
        const tariffType = cleanRequired(
          input.tariffTypeSnapshot || (packageRecord && packageRecord.tariffType),
          "Tariff type"
        );
        if (tariffType.length > 20) throw badRequest("Tariff type cannot exceed 20 characters.");
        if (input.customerId != null && !(await Customer.findByPk(parseId(input.customerId, "customerId"), { transaction }))) {
          throw notFound("Customer");
        }
        const notes = cleanOptional(input.notes, "Session notes", 255);

        const created = await Session.create({
          computerId,
          packageId: packageRecord ? packageRecord.id : null,
          customerId: input.customerId == null ? null : parseId(input.customerId, "customerId"),
          operatorId: context.user.id,
          startTime: new Date(),
          durationMinutes: 0,
          tariffTypeSnapshot: tariffType,
          priceSnapshot: price,
          packageDurationSnapshot: packageRecord ? packageRecord.durationMinutes : 0,
          totalCost: 0,
          status: "AKTIF",
          notes,
          createdAt: new Date(),
          updatedAt: new Date()
        }, { transaction });
        await computer.update({ status: "DIGUNAKAN", updatedAt: new Date() }, { transaction });
        return created;
      });
      return Session.findByPk(newSession.id, { include: includeSessionAssociations() });
    },
    stopSession: async (_parent, { id }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const sessionId = parseId(id);
      const finished = await saveAudited(context, "STOP_SESSION", "sessions", "Stopped computer session", async (transaction) => {
        const item = await Session.findByPk(sessionId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!item) throw notFound("Session");
        if (item.status !== "AKTIF") throw conflict("Only active sessions can be stopped.");

        const now = new Date();
        const elapsedMinutes = Math.max(1, Math.ceil((now.getTime() - new Date(item.startTime).getTime()) / 60000));
        const price = Number(item.priceSnapshot);
        const totalCost = item.packageDurationSnapshot > 0
          ? price
          : Math.round((price * elapsedMinutes / 60) * 100) / 100;
        await item.update({
          endTime: now,
          durationMinutes: elapsedMinutes,
          totalCost,
          status: "SELESAI",
          updatedAt: now
        }, { transaction });
        await Computer.update(
          { status: "TERSEDIA", updatedAt: now },
          { where: { id: item.computerId, status: "DIGUNAKAN" }, transaction }
        );
        await Transaction.create({
          sessionId: item.id,
          operatorId: context.user.id,
          invoiceNumber: generateInvoiceNumber(),
          subtotal: totalCost,
          discount: 0,
          totalPaid: totalCost,
          status: "BELUM_BAYAR",
          transactionDate: now
        }, { transaction });
        return item;
      });
      return Session.findByPk(finished.id, { include: includeSessionAssociations() });
    },
    cancelSession: async (_parent, { id, reason }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const sessionId = parseId(id);
      const cleanReason = cleanOptional(reason, "Cancel reason", 255);
      const cancelled = await saveAudited(context, "CANCEL_SESSION", "sessions", "Cancelled computer session", async (transaction) => {
        const item = await Session.findByPk(sessionId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!item) throw notFound("Session");
        if (item.status !== "AKTIF") throw conflict("Only active sessions can be cancelled.");

        const now = new Date();
        const combinedNotes = cleanReason
          ? [item.notes, `Dibatalkan: ${cleanReason}`].filter(Boolean).join(" | ").slice(0, 255)
          : item.notes;
        await item.update({
          endTime: now,
          durationMinutes: 0,
          totalCost: 0,
          status: "DIBATALKAN",
          notes: combinedNotes,
          updatedAt: now
        }, { transaction });
        await Computer.update(
          { status: "TERSEDIA", updatedAt: now },
          { where: { id: item.computerId, status: "DIGUNAKAN" }, transaction }
        );
        return item;
      });
      return Session.findByPk(cancelled.id, { include: includeSessionAssociations() });
    },
    createPayment: async (_parent, { input }, context) => {
      requireRole(context.user, "ADMIN", "OWNER", "OPERATOR");
      const transactionId = parseId(input.transactionId, "transactionId");
      const method = validateStatus(input.paymentMethod, paymentMethods, "paymentMethod");
      const amount = validatePrice(input.amount, "Payment amount", false);
      return saveAudited(context, "CREATE_PAYMENT", "payments", `Received ${amount} using ${method}`, async (transaction) => {
        const bill = await Transaction.findByPk(transactionId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!bill) throw notFound("Transaction");
        if (bill.status !== "BELUM_BAYAR") throw conflict("Transaction is already paid or cancelled.");

        const previousPayments = await Payment.sum("amount", {
          where: { transactionId },
          transaction
        }) || 0;
        const remaining = Math.max(0, Number(bill.totalPaid) - Number(previousPayments));
        if (amount > remaining + 0.001) throw badRequest("Payment amount exceeds the remaining balance.");

        const received = input.amountReceived == null ? amount : validatePrice(input.amountReceived, "Amount received");
        if (method === "TUNAI" && received < amount) {
          throw badRequest("Cash received cannot be less than the payment amount.");
        }
        if (method !== "TUNAI" && received !== amount) {
          throw badRequest("For non-cash payments, amount received must equal the payment amount.");
        }
        const changeAmount = method === "TUNAI" ? Math.round((received - amount) * 100) / 100 : 0;
        const payment = await Payment.create({
          transactionId,
          operatorId: context.user.id,
          paymentMethod: method,
          amount,
          amountReceived: received,
          changeAmount,
          paymentDate: new Date()
        }, { transaction });

        if (Number(previousPayments) + amount >= Number(bill.totalPaid) - 0.001) {
          await bill.update({ status: "LUNAS", paidAt: new Date() }, { transaction });
        }
        return payment;
      });
    }
  },
  ComputerType: {
    computers: (parent) => Computer.findAll({
      where: { typeId: parent.id },
      include: [{ model: ComputerType, as: "type" }],
      order: [["code", "ASC"]]
    }),
    packages: (parent) => Package.findAll({
      where: { typeId: parent.id },
      include: [{ model: ComputerType, as: "type" }],
      order: [["name", "ASC"]]
    })
  },
  Computer: {
    type: (parent) => parent.type || ComputerType.findByPk(parent.typeId)
  },
  Package: {
    type: (parent) => parent.type || ComputerType.findByPk(parent.typeId)
  },
  Session: {
    transaction: (parent) => parent.transaction || Transaction.findOne({ where: { sessionId: parent.id } })
  },
  Transaction: {
    payments: (parent) => parent.payments || Payment.findAll({ where: { transactionId: parent.id } })
  },
  Payment: {
    transaction: (parent) => parent.transaction || Transaction.findByPk(parent.transactionId, {
      include: includeTransactionAssociations()
    }),
    operator: (parent) => parent.operator || User.findByPk(parent.operatorId, { include: [roleInclude()] })
  }
};

module.exports = resolvers;
