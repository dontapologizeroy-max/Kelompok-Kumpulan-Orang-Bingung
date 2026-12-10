const GRAPHQL_ENDPOINT = import.meta.env.VITE_GRAPHQL_ENDPOINT || "/graphql";

export class ApiError extends Error {
  constructor(message, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export async function request(query, variables = {}, token) {
  let response;
  try {
    response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new ApiError(
      "Tidak dapat menghubungi backend. Pastikan server backend berjalan.",
      "NETWORK_ERROR",
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      `Backend mengirim respons yang tidak valid (HTTP ${response.status}).`,
      "INVALID_RESPONSE",
    );
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.errors?.map((error) => error.message).join(", ") ||
        `Permintaan gagal (HTTP ${response.status}).`,
      "HTTP_ERROR",
    );
  }

  if (payload.errors?.length) {
    const firstError = payload.errors[0];
    throw new ApiError(
      payload.errors.map((error) => error.message).join("\n"),
      firstError.extensions?.code || "GRAPHQL_ERROR",
    );
  }

  if (!payload.data) {
    throw new ApiError("Backend tidak mengembalikan data GraphQL.", "INVALID_RESPONSE");
  }
  return payload.data;
}

export const LOGIN = `
  mutation LoginStaff($username: String!, $password: String!) {
    loginStaff(username: $username, password: $password) {
      token
      user { id username fullName status role { id name } }
    }
  }
`;

export const ME = `
  query Me {
    me { id username fullName status role { id name } }
  }
`;

export const CORE_DATA = `
  query CoreData {
    roles { id name description }
    computerTypes { id name description createdAt }
    computers {
      id code specifications status createdAt updatedAt
      type { id name }
    }
    customers { id name phone memberCode isMember createdAt updatedAt }
    packages {
      id name tariffType durationMinutes price status description
      type { id name }
    }
    sessions {
      id startTime endTime durationMinutes tariffTypeSnapshot priceSnapshot packageDurationSnapshot totalCost status notes
      computer { id code status type { id name } }
      package { id name tariffType price durationMinutes }
      customer { id name memberCode }
      operator { id username fullName }
      transaction { id invoiceNumber totalPaid status }
    }
  }
`;

export const FINANCIAL_DATA = `
  query FinancialData {
    transactions {
      id invoiceNumber subtotal discount totalPaid status transactionDate paidAt
      session {
        id durationMinutes tariffTypeSnapshot priceSnapshot packageDurationSnapshot totalCost startTime endTime
        computer { id code type { id name } }
        customer { id name memberCode }
      }
      operator { id fullName }
      payments { id paymentMethod amount amountReceived changeAmount paymentDate }
    }
    payments {
      id paymentMethod amount amountReceived changeAmount paymentDate
      transaction { id invoiceNumber status }
      operator { id fullName }
    }
  }
`;

export const USERS_DATA = `
  query UsersData {
    users {
      id username fullName status createdAt updatedAt
      role { id name description }
    }
  }
`;

export const ACTIVITY_LOGS = `
  query ActivityLogs($limit: Int = 100) {
    activityLogs(limit: $limit) {
      id activity referenceTable referenceId description ipAddress createdAt
      user { id username fullName }
    }
  }
`;

export const CREATE_USER = `
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) { id username fullName status role { id name } }
  }
`;

export const SET_USER_STATUS = `
  mutation SetUserStatus($id: ID!, $status: String!) {
    setUserStatus(id: $id, status: $status) { id status }
  }
`;

export const CREATE_COMPUTER_TYPE = `
  mutation CreateComputerType($input: ComputerTypeInput!) {
    createComputerType(input: $input) { id name description createdAt }
  }
`;

export const UPDATE_COMPUTER_TYPE = `
  mutation UpdateComputerType($id: ID!, $input: ComputerTypeInput!) {
    updateComputerType(id: $id, input: $input) { id name description }
  }
`;

export const DELETE_COMPUTER_TYPE = `
  mutation DeleteComputerType($id: ID!) {
    deleteComputerType(id: $id)
  }
`;

export const CREATE_COMPUTER = `
  mutation CreateComputer($input: ComputerInput!) {
    createComputer(input: $input) { id code specifications status type { id name } }
  }
`;

export const UPDATE_COMPUTER = `
  mutation UpdateComputer($id: ID!, $input: ComputerInput!) {
    updateComputer(id: $id, input: $input) { id code specifications status type { id name } }
  }
`;

export const DELETE_COMPUTER = `
  mutation DeleteComputer($id: ID!) {
    deleteComputer(id: $id)
  }
`;

export const CREATE_CUSTOMER = `
  mutation CreateCustomer($input: CustomerInput!) {
    createCustomer(input: $input) { id name phone memberCode isMember }
  }
`;

export const UPDATE_CUSTOMER = `
  mutation UpdateCustomer($id: ID!, $input: CustomerInput!) {
    updateCustomer(id: $id, input: $input) { id name phone memberCode isMember }
  }
`;

export const DELETE_CUSTOMER = `
  mutation DeleteCustomer($id: ID!) {
    deleteCustomer(id: $id)
  }
`;

export const CREATE_PACKAGE = `
  mutation CreatePackage($input: PackageInput!) {
    createPackage(input: $input) {
      id name tariffType durationMinutes price status description type { id name }
    }
  }
`;

export const UPDATE_PACKAGE = `
  mutation UpdatePackage($id: ID!, $input: PackageInput!) {
    updatePackage(id: $id, input: $input) {
      id name tariffType durationMinutes price status description type { id name }
    }
  }
`;

export const DELETE_PACKAGE = `
  mutation DeletePackage($id: ID!) {
    deletePackage(id: $id)
  }
`;

export const START_SESSION = `
  mutation StartSession($input: StartSessionInput!) {
    startSession(input: $input) {
      id startTime status
      computer { id code status }
    }
  }
`;

export const STOP_SESSION = `
  mutation StopSession($id: ID!) {
    stopSession(id: $id) {
      id endTime durationMinutes totalCost status
      transaction { id invoiceNumber totalPaid status }
    }
  }
`;

export const CANCEL_SESSION = `
  mutation CancelSession($id: ID!, $reason: String) {
    cancelSession(id: $id, reason: $reason) {
      id endTime durationMinutes totalCost status notes
      computer { id code status }
    }
  }
`;

export const CREATE_PAYMENT = `
  mutation CreatePayment($input: PaymentInput!) {
    createPayment(input: $input) {
      id paymentMethod amount amountReceived changeAmount paymentDate
      transaction { id invoiceNumber status }
    }
  }
`;
