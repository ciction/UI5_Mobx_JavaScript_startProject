sap.ui.define([
    "mobx",
    "../model/Database"
], function (mobx, Database) {
    "use strict";

    var makeAutoObservable = mobx.makeAutoObservable;
    var autorun = mobx.autorun;
    var runInAction = mobx.runInAction;
    var toJS = mobx.toJS;

    class MainStore {
        constructor() {
            // === OBSERVABLES ===
            this.mainSwitch = "A";

            this.scenarioA_Switches = {
                s1: false,
                s2: false,
                s3: false
            };

            this.scenarioB_Switches = {
                s1: false,
                s2: false,
                s3: false
            };

            this.isInitialized = false;

            makeAutoObservable(this, {}, { autoBind: true });

            this._initPersistence();
        }

        // === PERSISTENCE ===
        _initPersistence() {
            var that = this;
            Database.init().then(function (db) {
                that.db = db;
                that.collection = db.appstate;

                // 1. LOAD
                return that.collection.findOne("main_state").exec();
            }).then(function (doc) {
                if (doc) {
                    var data = doc.toJSON();
                    runInAction(function () {
                        that.mainSwitch = data.mainSwitch;
                        that.scenarioA_Switches = data.scenarioA;
                        that.scenarioB_Switches = data.scenarioB;
                        that.isInitialized = true;
                    });
                } else {
                    // 2. INSERT DEFAULT (Fix applied here)
                    that.collection.insert({
                        id: "main_state",
                        mainSwitch: that.mainSwitch,
                        // Use toJS() to strip MobX proxies and save plain JSON
                        scenarioA: toJS(that.scenarioA_Switches),
                        scenarioB: toJS(that.scenarioB_Switches)
                    }).then(function () {
                        runInAction(function () {
                            that.isInitialized = true;
                        });
                    }).catch(function(err) {
                        console.error("RxDB Insert Failed:", err);
                    });
                }

                // 3. AUTO-SAVE
                autorun(function () {
                    if (that.isInitialized) {
                        that._saveState();
                    }
                });
            });
        }

        _saveState() {
            // Use toJS() here as well for saving
            this.collection.upsert({
                id: "main_state",
                mainSwitch: this.mainSwitch,
                scenarioA: toJS(this.scenarioA_Switches),
                scenarioB: toJS(this.scenarioB_Switches)
            });
        }

        // === COMPUTED VALUES ===
        get activeScenarioText() {
            return "Scenario " + this.mainSwitch + " is running";
        }

        get isScenarioA_ConditionMet() {
            return (
                this.scenarioA_Switches.s1 &&
                this.scenarioA_Switches.s2 &&
                this.scenarioA_Switches.s3
            );
        }

        get isScenarioB_ConditionMet() {
            var switches = Object.values(this.scenarioB_Switches);
            var activeCount = switches.filter(function (isOn) { return isOn; }).length;
            return activeCount >= 2;
        }

        get isTrafficLightOn() {
            if (this.mainSwitch === "A") {
                return this.isScenarioA_ConditionMet;
            }
            if (this.mainSwitch === "B") {
                return this.isScenarioB_ConditionMet;
            }
            return false;
        }

        get totalSwitchesOn() {
            var allSwitches = Object.values(this.scenarioA_Switches)
                .concat(Object.values(this.scenarioB_Switches));
            return allSwitches.filter(function (isOn) { return isOn; }).length;
        }

        // === ACTIONS ===
        setMainSwitch(scenario) {
            this.mainSwitch = scenario;
        }

        resetAll() {
            this.scenarioA_Switches = { s1: false, s2: false, s3: false };
            this.scenarioB_Switches = { s1: false, s2: false, s3: false };
        }
    }

    return new MainStore();
});