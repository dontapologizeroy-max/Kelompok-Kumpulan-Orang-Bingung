const { gql } = require("graphql-tag");

module.exports = gql`
  scalar DateTime

  type Role {
    id: ID!
    name: String!
    description: String
    createdAt: DateTime
  }

  type User {
    id: ID!
    username: String!
    fullName: String!
    status: String!
    role: Role!
    createdAt: DateTime
    updatedAt: DateTime
  }

  type ComputerType {
    id: ID!
    name: String!
    description: String
    createdAt: DateTime
    computers: [Computer!]!
    packages: [Package!]!
  }

  type Computer {
    id: ID!
    code: String!
    specifications: String
    status: String!
    type: ComputerType!
    createdAt: DateTime
    updatedAt: DateTime
  }

  type Customer {
    id: ID!
    name: String!
    phone: String
    memberCode: String
    isMember: Boolean!
    createdAt: DateTime
    updatedAt: DateTime
  }

  type Package {
    id: ID!
    name: String!
    tariffType: String!
    durationMinutes: Int!
    price: Float!
    status: String!
    description: String
    type: ComputerType!
    createdAt: DateTime
    updatedAt: DateTime
  }

  type Session {
    id: ID!
    computer: Computer!
    package: Package
    customer: Customer
    operator: User!
    startTime: DateTime!
    endTime: DateTime
    durationMinutes: Int!
    tariffTypeSnapshot: String!
    priceSnapshot: Float!
    packageDurationSnapshot: Int!
    totalCost: Float!
    status: String!
    notes: String
    transaction: Transaction
    createdAt: DateTime
    updatedAt: DateTime
  }

  type Transaction {
    id: ID!
    session: Session!
    operator: User!
    invoiceNumber: String!
    subtotal: Float!
    discount: Float!
    totalPaid: Float!
    status: String!
    transactionDate: DateTime!
    paidAt: DateTime
    payments: [Payment!]!
  }

  type Payment {
    id: ID!
    transaction: Transaction!
    operator: User!
    paymentMethod: String!
    amount: Float!
    amountReceived: Float!
    changeAmount: Float!
    paymentDate: DateTime!
  }

  type ActivityLog {
    id: ID!
    user: User!
    activity: String!
    referenceTable: String
    referenceId: String
    description: String
    ipAddress: String
    createdAt: DateTime!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input CreateUserInput {
    roleId: ID!
    username: String!
    password: String!
    fullName: String!
  }

  input ComputerTypeInput {
    name: String!
    description: String
  }

  input ComputerInput {
    typeId: ID!
    code: String!
    specifications: String
    status: String
  }

  input CustomerInput {
    name: String!
    phone: String
    memberCode: String
    isMember: Boolean
  }

  input PackageInput {
    typeId: ID!
    name: String!
    tariffType: String!
    durationMinutes: Int!
    price: Float!
    status: String
    description: String
  }

  input StartSessionInput {
    computerId: ID!
    packageId: ID
    customerId: ID
    tariffTypeSnapshot: String
    priceSnapshot: Float
    notes: String
  }

  input PaymentInput {
    transactionId: ID!
    paymentMethod: String!
    amount: Float!
    amountReceived: Float
  }

  type Query {
    me: User
    roles: [Role!]!
    users: [User!]!
    computerTypes: [ComputerType!]!
    computers(typeId: ID, status: String): [Computer!]!
    customers(search: String): [Customer!]!
    packages(typeId: ID, status: String): [Package!]!
    sessions(status: String, computerId: ID, customerId: ID): [Session!]!
    transactions(status: String): [Transaction!]!
    payments(transactionId: ID): [Payment!]!
    activityLogs(limit: Int = 100): [ActivityLog!]!
  }

  type Mutation {
    loginStaff(username: String!, password: String!): AuthPayload!
    createUser(input: CreateUserInput!): User!
    setUserStatus(id: ID!, status: String!): User!

    createComputerType(input: ComputerTypeInput!): ComputerType!
    updateComputerType(id: ID!, input: ComputerTypeInput!): ComputerType!
    deleteComputerType(id: ID!): Boolean!

    createComputer(input: ComputerInput!): Computer!
    updateComputer(id: ID!, input: ComputerInput!): Computer!
    deleteComputer(id: ID!): Boolean!

    createCustomer(input: CustomerInput!): Customer!
    updateCustomer(id: ID!, input: CustomerInput!): Customer!
    deleteCustomer(id: ID!): Boolean!

    createPackage(input: PackageInput!): Package!
    updatePackage(id: ID!, input: PackageInput!): Package!
    deletePackage(id: ID!): Boolean!

    startSession(input: StartSessionInput!): Session!
    stopSession(id: ID!): Session!
    cancelSession(id: ID!, reason: String): Session!
    createPayment(input: PaymentInput!): Payment!
  }
`;
