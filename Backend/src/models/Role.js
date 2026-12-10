module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Role",
    {
      id: { type: DataTypes.TINYINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_role" },
      name: { type: DataTypes.STRING(30), allowNull: false, unique: true, field: "nama_role" },
      description: { type: DataTypes.STRING(150), field: "deskripsi" },
      createdAt: { type: DataTypes.DATE, field: "created_at" }
    },
    { tableName: "roles", timestamps: false }
  );
