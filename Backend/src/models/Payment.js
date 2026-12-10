module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Payment",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_payment" },
      transactionId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_transaction" },
      operatorId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_operator" },
      paymentMethod: { type: DataTypes.STRING(20), allowNull: false, field: "metode_pembayaran" },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, validate: { min: 0.01 }, field: "jumlah_dibayar" },
      amountReceived: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: "uang_diterima" },
      changeAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: "kembalian" },
      paymentDate: { type: DataTypes.DATE, allowNull: false, field: "tanggal_bayar" }
    },
    {
      tableName: "payments",
      timestamps: false,
      validate: {
        paymentMethodIsSupported() {
          if (!["TUNAI", "QRIS", "TRANSFER"].includes(this.paymentMethod)) {
            throw new Error("Payment method must be TUNAI, QRIS, or TRANSFER.");
          }
        }
      }
    }
  );
