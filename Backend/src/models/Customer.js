module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Customer",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_customer" },
      name: { type: DataTypes.STRING(100), allowNull: false, field: "nama_customer" },
      phone: { type: DataTypes.STRING(20), field: "no_telepon" },
      memberCode: { type: DataTypes.STRING(30), unique: true, field: "kode_member" },
      isMember: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "status_member" },
      createdAt: { type: DataTypes.DATE, field: "created_at" },
      updatedAt: { type: DataTypes.DATE, field: "updated_at" }
    },
    { tableName: "customers", timestamps: false }
  );
