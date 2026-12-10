const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { test } = require("node:test");

process.env.DB_NAME = process.env.DB_NAME || "xdy_billing_test";
process.env.DB_USER = process.env.DB_USER || "test";
process.env.JWT_SECRET = "backend-tests-only-secret";

const { ApolloServer } = require("@apollo/server");
const jwt = require("jsonwebtoken");
const createAuthContext = require("../src/middlewares/authContext");
const typeDefs = require("../src/graphql/typeDefs");
const resolvers = require("../src/graphql/resolvers");
const { Computer, ComputerType, Package, Payment } = require("../src/models");
const { parseId } = require("../src/graphql/utils");

test("GraphQL schema exposes operations for the diagram entities", async () => {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();
  try {
    const result = await server.executeOperation({
      query: `{
        __schema {
          queryType { fields { name } }
          mutationType { fields { name } }
          types { name }
        }
      }`
    });
    assert.equal(result.body.kind, "single");
    assert.equal(result.body.singleResult.errors, undefined);
    const schema = result.body.singleResult.data.__schema;
    const queries = schema.queryType.fields.map(({ name }) => name);
    const mutations = schema.mutationType.fields.map(({ name }) => name);
    const types = schema.types.map(({ name }) => name);
    assert.ok(queries.includes("computers"));
    assert.ok(queries.includes("activityLogs"));
    assert.ok(mutations.includes("startSession"));
    assert.ok(mutations.includes("stopSession"));
    assert.ok(mutations.includes("cancelSession"));
    assert.ok(mutations.includes("createPayment"));
    assert.ok(types.includes("ComputerType"));
    assert.ok(types.includes("Transaction"));
  } finally {
    await server.stop();
  }
});

test("database schema matches the ERD tables, connects every table, and contains no enum columns", async () => {
  const schema = await readFile(require.resolve("../database/schema.sql"), "utf8");
  assert.doesNotMatch(schema, /\bENUM\b/i);
  const tables = [
    "roles", "users", "computer_types", "computers", "customers",
    "packages", "sessions", "transactions", "payments", "activity_logs"
  ];
  for (const table of tables) {
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`));
  }
  for (const tier of ["REGULER", "VIP", "VVIP"]) {
    assert.match(schema, new RegExp(`'${tier}'`));
  }
  assert.match(schema, /FOREIGN KEY.*REFERENCES roles/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES computer_types/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES computers/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES customers/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES packages/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES sessions/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES transactions/s);
  assert.match(schema, /FOREIGN KEY.*REFERENCES users/s);
});

test("all database status, type, and payment-method fields use validated strings", async () => {
  assert.equal(ComputerType.rawAttributes.name.type.key, "STRING");
  assert.equal(Computer.rawAttributes.status.type.key, "STRING");
  assert.equal(Payment.rawAttributes.paymentMethod.type.key, "STRING");

  for (const validTier of ["REGULER", "VIP", "VVIP"]) {
    await ComputerType.build({ name: validTier }).validate();
  }
  await assert.rejects(
    ComputerType.build({ name: "STANDARD" }).validate(),
    /isIn/
  );

  await assert.rejects(
    Computer.build({ typeId: 1, code: "PC-01", status: "INVALID" }).validate(),
    /isIn/
  );
  await assert.rejects(
    Payment.build({
      transactionId: 1,
      operatorId: 1,
      paymentMethod: "INVALID",
      amount: 10,
      amountReceived: 10,
      changeAmount: 0,
      paymentDate: new Date()
    }).validate(),
    /Payment method must be/
  );
  await assert.rejects(
    Package.build({
      typeId: 1,
      name: "Free package",
      tariffType: "PAKET",
      durationMinutes: 60,
      price: 0,
      status: "AKTIF"
    }).validate(),
    /min/
  );
});

test("JWT context preserves unsigned big IDs and rejects invalid identities", () => {
  const contextFor = (claims, subject) => {
    const token = jwt.sign(claims, process.env.JWT_SECRET, { subject });
    return createAuthContext({
      req: { headers: { authorization: `Bearer ${token}` } }
    });
  };

  assert.equal(
    contextFor({ role: "ADMIN", type: "staff" }, "18446744073709551615").user.id,
    "18446744073709551615"
  );
  for (const [claims, subject] of [
    [{ role: "ADMIN", type: "staff" }, "not-an-id"],
    [{ role: "ROOT", type: "staff" }, "7"],
    [{ role: "ADMIN", type: "member" }, "7"]
  ]) {
    assert.throws(
      () => contextFor(claims, subject),
      (error) => error.extensions.code === "UNAUTHENTICATED"
    );
  }
});

test("GraphQL IDs are checked without losing BIGINT precision", () => {
  assert.equal(parseId("9007199254740993"), "9007199254740993");
  assert.throws(() => parseId("0"), { extensions: { code: "BAD_USER_INPUT" } });
  assert.throws(
    () => parseId("18446744073709551616"),
    { extensions: { code: "BAD_USER_INPUT" } }
  );
});
