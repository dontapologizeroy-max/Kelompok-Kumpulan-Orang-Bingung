module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Package",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, field: "id_package" },
      typeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "id_type" },
      name: { type: DataTypes.STRING(60), allowNull: false, field: "nama_paket" },
      tariffType: { type: DataTypes.STRING(20), allowNull: false, field: "jenis_tarif" },
      durationMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "durasi_menit" },
      price: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        validate: { min: 0.01 },
        field: "harga"
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "AKTIF",
        validate: { isIn: [["AKTIF", "NONAKTIF"]] }
      },
      description: { type: DataTypes.STRING(255), field: "deskripsi" },
      createdAt: { type: DataTypes.DATE, field: "created_at" },
      updatedAt: { type: DataTypes.DATE, field: "updated_at" }
    },
    { tableName: "packages", timestamps: false }
  );
