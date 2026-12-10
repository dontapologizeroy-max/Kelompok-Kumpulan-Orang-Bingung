module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Transaction",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_transaction" },
      sessionId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true, field: "id_session" },
      operatorId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_operator" },
      invoiceNumber: { type: DataTypes.STRING(50), allowNull: false, unique: true, field: "no_invoice" },
      subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      discount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: "diskon" },
      totalPaid: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: "total_bayar" },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "BELUM_BAYAR",
        validate: { isIn: [["BELUM_BAYAR", "LUNAS", "DIBATALKAN"]] }
      },
      transactionDate: { type: DataTypes.DATE, allowNull: false, field: "tanggal_transaksi" },
      paidAt: { type: DataTypes.DATE, field: "paid_at" }
    },
    { tableName: "transactions", timestamps: false }
  );
