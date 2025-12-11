sap.ui.define([
	"./BaseController", 
	"../store/MainStore",
    "cpro/js/ui5/mobx/MobxModel"
], function (BaseController, mainStore, MobxModelModule) {
	"use strict";

	return BaseController.extend("com.myorg.myapp.controller.Main", {

		onInit: function () {
			// 1. Create the MobxModel wrapping our store
			// 'mainStore' is the singleton instance returned from MainStore.js
			var MobxModel = MobxModelModule.MobxModel;
			var model = new MobxModel(mainStore);

			// 2. Bind it to the view (unnamed model = default)
			this.getView().setModel(model);
		},

		onResetAll: function () {
			mainStore.resetAll();
		}


	});
});



