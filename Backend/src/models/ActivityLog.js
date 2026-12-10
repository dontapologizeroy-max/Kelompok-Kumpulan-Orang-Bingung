module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "ActivityLog",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_log" },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: "id_user" },
      activity: { type: DataTypes.STRING(100), allowNull: false, field: "aktivitas" },
      referenceTable: { type: DataTypes.STRING(50), field: "tabel_referensi" },
      referenceId: { type: DataTypes.STRING(50), field: "id_referensi" },
      description: { type: DataTypes.TEXT, field: "keterangan" },
      ipAddress: { type: DataTypes.STRING(45), field: "ip_address" },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: "waktu" }
    },
    { tableName: "activity_logs", timestamps: false }
  );
