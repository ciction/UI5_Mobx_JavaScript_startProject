sap.ui.define([
    "rxdb",
    "rxdb/plugins/storage-dexie",
    "rxdb/plugins/dev-mode",
    "rxdb/plugins/validate-ajv"
], function (rxdb, storageDexie, devMode, validateAjv) {
    "use strict";

    var createRxDatabase = rxdb.createRxDatabase;
    var addRxPlugin = rxdb.addRxPlugin;
    
    var getRxStorageDexie = storageDexie.getRxStorageDexie;
    var RxDBDevModePlugin = devMode.RxDBDevModePlugin;
    
    // 2. Extract the wrapper function
    var wrappedValidateAjvStorage = validateAjv.wrappedValidateAjvStorage;

    // 3. Initialize storage
    var storage = getRxStorageDexie();

    // 4. Enable dev-mode and wrap storage
    if (RxDBDevModePlugin) {
        addRxPlugin(RxDBDevModePlugin);
        
        //  Wrap the actual storage with the validator
        storage = wrappedValidateAjvStorage({
            storage: storage
        });
    }

    var _dbPromise = null;

    var Datasbase = {
        init: function () {
            if (_dbPromise) {
                return _dbPromise;
            }

            _dbPromise = createRxDatabase({
                name: "myFiori5appdb",
                storage: storage, 
                multiInstance: true,
                ignoreDuplicate: true
            }).then(function (db) {
                return db.addCollections({
                    appstate: {
                        schema: {
                            title: "appstate",
                            version: 0,
                            primaryKey: "id",
                            type: "object",
                            properties: {
                                id: { type: "string", maxLength: 100 },
                                mainSwitch: { type: "string" },
                                scenarioA: {
                                    type: "object",
                                    properties: {
                                        s1: { type: "boolean" },
                                        s2: { type: "boolean" },
                                        s3: { type: "boolean" }
                                    }
                                },
                                scenarioB: {
                                    type: "object",
                                    properties: {
                                        s1: { type: "boolean" },
                                        s2: { type: "boolean" },
                                        s3: { type: "boolean" }
                                    }
                                }
                            },
                            required: ["id"]
                        }
                    }
                }).then(function () {
                    return db;
                });
            });

            return _dbPromise;
        }
    };

    return Database;
});