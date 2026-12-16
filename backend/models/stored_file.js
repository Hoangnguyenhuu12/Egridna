const { DataTypes } = require('sequelize');

// Egridna: uploaded files kept in the database for serverless hosts, where
// the local disk is temporary (see services/fileStore.js). `path` is the
// file's path inside the uploads folder, with forward slashes.
module.exports = (sequelize) => {
    const StoredFile = sequelize.define(
        'StoredFile',
        {
            path: {
                type: DataTypes.STRING(512),
                primaryKey: true,
            },
            data: {
                type: DataTypes.BLOB,
                allowNull: false,
            },
            size: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
        },
        {
            tableName: 'stored_files',
            timestamps: true,
            underscored: true,
        }
    );

    return StoredFile;
};
