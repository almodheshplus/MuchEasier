const { app, BrowserWindow, Menu, MenuItem, ipcMain } = require("electron");
const path = require("path");

// Check for squirrel events and quit immediately
if (require('electron-squirrel-startup')) {
  app.quit();
}

function handlePrintInvoice(event, invoice_id) {
    const theWebContents = event.sender;
    const parentWin = BrowserWindow.fromWebContents(theWebContents);

    const printWindow = new BrowserWindow({
        parent: parentWin,
        modal: true,
        title: "MuchEasier - Print Invoice",
        icon: path.join(__dirname, "icon.png"),
        alwaysOnTop: true,
        width: 700,
        height: 600,
        titleBarStyle: 'hidden',
        titleBarOverlay: true
    });
    printWindow.loadURL("http://127.0.0.1:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/print-invoice/"+invoice_id);
    printWindow.center();
    // printWindow.webContents.openDevTools();
    printWindow.on("ready-to-show", () => {
        // ensure that page is finished loading
        printWindow.webContents.on('did-finish-load', () => {
            // print the page
            printWindow.webContents.print({
                silent: false, // Show print dialog
                printBackground: true, // Print background colors and images
                pageSize: "A4",
                scaleFactor: 100
            }, (success, errorType) => {
                // if there is error in printing the invoice out window won't be closed
                if (!success) return;
                // close the window after printing the page
                printWindow.close();
            });
        });
    });
}

const server = require("./server");

// Main window
function main() {
    loadingWindow = new BrowserWindow({
        icon: path.join(__dirname, "icon.png"),
        alwaysOnTop: true,
        transparent: true,
        width: 150,
        height: 150,
        frame: false
    })
    loadingWindow.center();
    loadingWindow.loadFile(path.join(__dirname, "template", "loading.html"))

    // the main window
    mainWindow = new BrowserWindow(
        {
            icon: path.join(__dirname, "icon.png"),
            show: false,
            width: 900,
            height: 700,
            webPreferences: {
                preload: path.join(__dirname, 'preload.js')
            }
        }
    );
    mainWindow.loadFile(path.join(__dirname, "template", "index.html"));
    mainWindow.center();

    // Show DevTools
    // mainWindow.webContents.openDevTools();

    mainWindow.on("ready-to-show", () => {
        loadingWindow.destroy()
        mainWindow.show()
    })

    // Menu
    const menu = new Menu();
    menu.append(new MenuItem ({
        label: "ملف",
        submenu: [{
                role: "help",
                click: () => {
                    const helpWindow = new BrowserWindow({
                        modal: true,
                        parent: mainWindow,
                        width: 300,
                        height: 150,
                        resizable: false,
                        titleBarStyle: "hidden",
                        titleBarOverlay: true,
                    });
                    helpWindow.loadFile(path.join(__dirname, "template", "help.html"));
                    helpWindow.center()
                }
            }]
    })
    );
    Menu.setApplicationMenu(menu);

}

// Create the app and show the browser window
app.on("ready", () => {
    ipcMain.on('print-invoice', handlePrintInvoice);
    main();
})

// For Windows or Linux
app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});
// For Windows or Linux
app.on("close", () => {
    if (process.platform !== "darwin") app.quit();
});