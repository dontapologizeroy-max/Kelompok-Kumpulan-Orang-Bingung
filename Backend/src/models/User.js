module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "User",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_user" },
      roleId: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, field: "id_role" },
      username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: "password_hash" },
      fullName: { type: DataTypes.STRING(100), allowNull: false, field: "nama_lengkap" },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "AKTIF",
        validate: { isIn: [["AKTIF", "NONAKTIF"]] }
      },
      createdAt: { type: DataTypes.DATE, field: "created_at" },
      updatedAt: { type: DataTypes.DATE, field: "updated_at" }
    },
    {
      tableName: "users",
      timestamps: false,
      defaultScope: { attributes: { exclude: ["passwordHash"] } }
    }
  );
