module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Computer",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_computer" },
      typeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "id_type" },
      code: { type: DataTypes.STRING(20), allowNull: false, unique: true, field: "kode_computer" },
      specifications: { type: DataTypes.TEXT, field: "spesifikasi" },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "TERSEDIA",
        validate: {
          isIn: [["TERSEDIA", "DIGUNAKAN", "MAINTENANCE", "OFFLINE"]]
        }
      },
      createdAt: { type: DataTypes.DATE, field: "created_at" },
      updatedAt: { type: DataTypes.DATE, field: "updated_at" }
    },
    { tableName: "computers", timestamps: false }
  );
