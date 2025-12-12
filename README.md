# UI5 Application com.myorg.myapp

This details how to transform a standard UI5 JavaScript project into a MobX-powered app with state management.



## 🚀 MobX Integration Guide

This project was initialized using the `yo easy-ui5` **app** template.
```bash
yo easy-ui5 app
```
 To enable state management via **MobX** and **ui5-mobx**, the following steps were taken:

### 1\. Install Dependencies

We installed the runtime libraries for state management and the build tooling required to load NPM packages and transpile the TypeScript-based `ui5-mobx` library to JavaScript on the fly.

```bash
# Runtime dependencies
npm install mobx ui5-mobx

# Development/Tooling dependencies
npm install --save-dev ui5-tooling-modules ui5-tooling-transpile
```

### 2\. Configure UI5 Tooling (`ui5.yaml`)

We configured the server to handle NPM modules and transpile dependencies. This is critical because `ui5-mobx` is distributed as TypeScript, so we need `ui5-tooling-transpile` to convert it to JavaScript at runtime, even though our app is written in JavaScript.

**Key changes in `ui5.yaml`:**

1.  Added `ui5-tooling-modules-task`.
2.  Added `ui5-tooling-transpile-middleware` (with `transpileDependencies: true`).
3.  Added `ui5-tooling-modules-middleware`.
4.  Explicitly included `cpro.js.ui5.mobx` in settings.

<!-- end list -->

```yaml
builder:
  customTasks:
    - name: ui5-tooling-modules-task
      afterTask: replaceVersion
      configuration:
        addToNamespace: true
  settings:
    includeDependency:
      - cpro.js.ui5.mobx

server:
  customMiddleware:
    # ... existing middleware ...
    
    # 1. Transpile Middleware (Must come before modules middleware)
    - name: ui5-tooling-transpile-middleware
      afterMiddleware: ui5-middleware-livereload
      configuration:
        transpileTypeScript: true
        transpileDependencies: true # Required to compile node_modules/ui5-mobx

    # 2. Modules Middleware
    - name: ui5-tooling-modules-middleware
      afterMiddleware: ui5-tooling-transpile-middleware
```

### 3\. Create the Store (`MainStore.js`)

We created a singleton store using standard `sap.ui.define` syntax. Note that we import `mobx` as a module.

**`webapp/store/MainStore.js`:**

```javascript
sap.ui.define([
    "mobx"
], function (mobx) {
    "use strict";
    var makeAutoObservable = mobx.makeAutoObservable;

    class MainStore {
        constructor() {
            this.someState = "Hello MobX";
            makeAutoObservable(this, {}, { autoBind: true });
        }
        // actions and computeds...
    }
    return new MainStore();
});
```

### 4\. Initialize in Controller (`Main.controller.js`)

We bound the store to the view using the `MobxModel`.

**Important Note:** Because of how `ui5-mobx` is transpiled from TypeScript to UI5 AMD modules, the import returns a module object containing the class. We must access `.MobxModel` property to get the constructor.

```javascript
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "../store/MainStore",
    "cpro/js/ui5/mobx/MobxModel" // Import the library
], function (Controller, mainStore, MobxModelModule) {
    "use strict";

    return Controller.extend("com.myorg.myapp.controller.Main", {
        onInit: function () {
            // Extract the constructor from the module object
            var MobxModel = MobxModelModule.MobxModel;
            
            // Initialize the model with our singleton store
            var model = new MobxModel(mainStore);
            
            // Bind to the view
            this.getView().setModel(model);
        },
        
        // ... actions calling mainStore methods
    });
});
```

### 5\. View Binding (`Main.view.xml`)

We updated the XML view to bind directly to the MobX store properties and computed values using standard UI5 binding syntax (e.g., `{/propertyName}`).

```xml
<Switch state="{/scenarioA_Switches/s1}" />
<Text text="{/activeScenarioText}" />
```



# 🖥️ Electron Integration (Offline App)
To package your MobX UI5 app as an offline-ready Electron application, perform the following manual steps after generation.

### 1. Install Electron

```bash
npm install --save-dev electron
```
### 2. Create Electron Entry Point
Create a file named `electron-main.js` in the root of your project:

```JavaScript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow () {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Load the offline build
  win.loadFile(path.join(__dirname, 'dist/index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
```

### 3. Update `package.json`

Add the main entry point and a start script.

```JSON
{
  "main": "electron-main.js",
  "scripts": {
    "app:start": "electron ."
  }
}
```

### 4. Update `ui5.yaml` 

Update the configuration to ensure dependencies (like `mobx` and `ui5-mobx`) are transpiled into the build folder and shared correctly.

A. Builder Configuration: Add the transpiler task and set `addToNamespace: false` for modules.


```YAML
builder:
  customTasks:
    - name: ui5-tooling-modules-task
      afterTask: replaceVersion
      configuration:
        addToNamespace: false
    - name: ui5-tooling-transpile-task
      afterTask: replaceVersion
      configuration:
        removeConsoleStatements: true
        transpileAsync: true
        transpileTypeScript: true
        debug: true
        transpileDependencies: true 
```
B. Server Configuration: Update the middleware to disable namespacing.

```YAML
server:
  customMiddleware:
    - name: ui5-tooling-modules-middleware
      afterMiddleware: ui5-tooling-transpile-middleware
      configuration:
        addToNamespace: false
```

### 5. Build and Run
Generate the self-contained build:


```Bash
npm run build:opt
```
Start the Electron app:

```Bash
npm run app:start
```