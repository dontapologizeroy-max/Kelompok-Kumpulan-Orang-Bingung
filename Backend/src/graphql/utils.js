const { GraphQLError } = require("graphql");

function parseId(value, label = "id") {
  const rawId = String(value);
  if (!/^[1-9]\d*$/.test(rawId)) {
    throw new GraphQLError(`${label} must be a positive integer.`, {
      extensions: { code: "BAD_USER_INPUT" }
    });
  }
  if (BigInt(rawId) > 18446744073709551615n) {
    throw new GraphQLError(`${label} is outside the supported range.`, {
      extensions: { code: "BAD_USER_INPUT" }
    });
  }
  return rawId;
}

function notFound(entity) {
  return new GraphQLError(`${entity} was not found.`, {
    extensions: { code: "NOT_FOUND" }
  });
}

function badRequest(message) {
  return new GraphQLError(message, {
    extensions: { code: "BAD_USER_INPUT" }
  });
}

function conflict(message) {
  return new GraphQLError(message, {
    extensions: { code: "CONFLICT" }
  });
}

module.exports = { parseId, notFound, badRequest, conflict };
