module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Session",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_session" },
      computerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_computer" },
      packageId: { type: DataTypes.BIGINT.UNSIGNED, field: "id_package" },
      customerId: { type: DataTypes.BIGINT.UNSIGNED, field: "id_customer" },
      operatorId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_operator" },
      startTime: { type: DataTypes.DATE, allowNull: false, field: "waktu_mulai" },
      endTime: { type: DataTypes.DATE, field: "waktu_selesai" },
      durationMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: "durasi_menit" },
      tariffTypeSnapshot: { type: DataTypes.STRING(20), allowNull: false, field: "jenis_tarif_snapshot" },
      priceSnapshot: { type: DataTypes.DECIMAL(12, 2), allowNull: false, field: "harga_snapshot" },
      packageDurationSnapshot: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: "durasi_paket_snapshot" },
      totalCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: "total_biaya" },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "AKTIF",
        validate: { isIn: [["AKTIF", "SELESAI", "DIBATALKAN"]] }
      },
      notes: { type: DataTypes.STRING(255), field: "catatan" },
      createdAt: { type: DataTypes.DATE, field: "created_at" },
      updatedAt: { type: DataTypes.DATE, field: "updated_at" }
    },
    { tableName: "sessions", timestamps: false }
  );
