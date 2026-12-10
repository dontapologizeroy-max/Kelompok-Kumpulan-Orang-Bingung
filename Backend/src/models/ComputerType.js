module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "ComputerType",
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_type" },
      name: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
        validate: {
          isIn: [["REGULER", "VIP", "VVIP"]]
        },
        field: "nama_type"
      },
      description: { type: DataTypes.TEXT, field: "deskripsi" },
      createdAt: { type: DataTypes.DATE, field: "created_at" }
    },
    { tableName: "computer_types", timestamps: false }
  );
