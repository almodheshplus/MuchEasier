const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3");
const path = require("path");
const fs = require("fs");

// Init Server
const server = express();
const PORT = 3000;
const DB_LOCATION = "./resources/db.sqlite";

// Server uses
server.use(express.static(path.join(__dirname, 'template', 'assets')));

server.set("view engine", "ejs");
server.set('views', __dirname + '/template');

// to prevent others from accessing the api
const secret = "/H6YunXsde4_7C53d4HH986_j8jm_s2";

// Filters
const timestampToDate = (timestamp) => {
    const d = new Date(+timestamp * 1000);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0'); // Month is 0-indexed
    const day = d.getDate().toString().padStart(2, '0');
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
}

// to make others scared
server.get("/", (req, res) => {
    res.status(403).send("You aren't allowed to be here!<br>Get out now!");
})

// to make others scared
server.get("/H6YunXsde4_7C53d4HH986_j8jm_s2/print-invoice/:invoice_id", (req, res) => {
    let settings;
    try {
        const fileContents = fs.readFileSync("./resources/settings.json", "utf-8");
        settings = JSON.parse(fileContents);
    } catch (error) {
        return res.status(500).send("<h1>حدث خطأ، لا يمكن الحصول على معلومات الشركة.</h1>");
    }
    
    let invoiceData = {};
    const db = new sqlite3.Database(DB_LOCATION);
    db.get("SELECT * FROM `invoices` INNER JOIN `clients` ON invoices.client=clients.client_id WHERE invoice_id=?;", [req.params.invoice_id], (err, row) => {
        const productsString = row.products.split(",");
        invoiceData["invoice"] = row;
        const productsArray = {productsIds: productsString.map(x => x.split(":")[0]), quantities: productsString.map(x => x.split(":")[1])};
        // get all invoice products information
        db.all(`SELECT * FROM products LEFT JOIN stocks ON products.stock_id=stocks.id WHERE stock_id NOT NULL AND product_id IN (${productsArray.productsIds.join(",")});`, (err, rows) => {
            for (let r of rows) {
                // r.product_id type is number so it must be string, since productsIds is string[]
                r["amount"] = productsArray.quantities[productsArray.productsIds.indexOf(String(r.product_id))]
            }

            invoiceData["products"] = rows;
            
            // console.log(invoiceData["products"]);

            res.render("invoice", {
                settings: settings,
                invoice: invoiceData,
                timestampToDate
            });
        });

    });
    db.close()

})

// Server uses
server.use(express.json())
server.use(cors())

// invoices
server.post(`${secret}/invoices`, (req, res) => {
    let data = {table: [], info: {}};
    const db = new sqlite3.Database(DB_LOCATION);
    const limit = req.body?.limit || 50;
    const offset = req.body?.offset || 0;
    const client = (req.body?.client) ? ` AND \`client\`=${req.body.client}`: "";
    db.all(`SELECT * FROM \`invoices\` LEFT JOIN \`clients\` ON invoices.client=clients.client_id WHERE 1${client} ORDER BY \`invoice_id\` DESC LIMIT ${limit} OFFSET ${offset};`, (err, rows) => {
        data.table.push(...rows);
        db.get("SELECT COUNT(*) AS `total` FROM `invoices`;", (err, row) => {
            data.info = row;
            res.json(data);
        });
    })

    db.close()
});
server.post(`${secret}/insert-invoice`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    // console.log(Object.values(req.body));
    // Note: time will be timestamp in seconds
    db.run(`INSERT INTO \`invoices\` (\`client\`, \`products\`, \`time\`) VALUES (?, ?, ?);`, Object.values(req.body), function (err) {
        if (err) return res.json({error: true});

        return res.json({invoice_id: this.lastID});

    });
    db.close()
});
server.post(`${secret}/delete-invoice`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`DELETE FROM invoices WHERE invoice_id=?;`, [req.body.invoice_id], (err) => {
        if (err) return res.json({error: true});

        return res.json({error: false});
    });
    db.close()
});
server.post(`${secret}/preview-invoice`, (req, res) => {
    const responseData = {};
    const db = new sqlite3.Database(DB_LOCATION);
    db.get("SELECT * FROM `invoices` INNER JOIN `clients` ON invoices.client=clients.client_id WHERE invoice_id=?;", [req.body.invoice_id], (err, row) => {
        responseData["invoice"] = row;
        const productsString = row.products.split(",");
        const productsArray = {productsIds: productsString.map(x => x.split(":")[0]), quantities: productsString.map(x => x.split(":")[1])};

        // get all invoice products information
        db.all(`SELECT * FROM products LEFT JOIN stocks ON products.stock_id=stocks.id WHERE stock_id NOT NULL AND product_id IN (${productsArray.productsIds.join(",")});`, (err, rows) => {
            for (let r of rows) {
                // r.product_id type is number so it must be string, since productsIds is string[]
                r["amount"] = productsArray.quantities[productsArray.productsIds.indexOf(String(r.product_id))]
            }

            responseData["products"] = rows;

            // return the result
            res.json(responseData);

        });

    });
    db.close()
});

// clients
server.post(`${secret}/clients`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    const limit = req.body?.limit || 50;
    const offset = req.body?.offset || 0;
    // const client = (req.body?.client) ? ` AND \`client\`=${req.body.client}`: "";
    db.all(`SELECT * FROM \`clients\` ORDER BY \`client_id\` DESC LIMIT ${limit} OFFSET ${offset};`, (err, rows) => {
        res.json(rows)
    })

    db.close()
});
// insert client
server.post(`${secret}/insert-client`, (req, res) => {
    const b = req.body;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`INSERT INTO clients (client_name, phone, address) VALUES (?, ?, ?);`, [b.cname, b.cphone || null, b.caddress || null], function (err) {
        if (err) return res.json({error: true});

        return res.json({id: this.lastID})
    });
    db.close()
});
// delete client
server.post(`${secret}/delete-client`, (req, res) => {
    const client_id = req.body.client_id;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`DELETE FROM clients WHERE client_id=?;`, [client_id], (err) => {
        if (err) {
            return res.json({error: true});
        }
        return res.json({error: false});
    });
    db.close()
});

// products
server.post(`${secret}/products`, (req, res) => {
    let data = {table: [], info: {}};
    const db = new sqlite3.Database(DB_LOCATION);
    const limit = req.body?.limit || 50;
    const offset = req.body?.offset || 0;
    const like = (req.body?.like?.trim()) ? ` AND \`product_name\` LIKE "%${req.body.like}%"`: "";
    db.all(`SELECT * FROM \`products\` INNER JOIN stocks ON products.stock_id=stocks.id WHERE 1${like} ORDER BY \`product_id\` DESC LIMIT ${limit} OFFSET ${offset};`, (err, rows) => {
        data.table.push(...rows);
        db.get("SELECT COUNT(*) AS `total` FROM `products`;", (err, row) => {
            data.info = row;
            res.json(data);
        });
    })
    
    db.close()
});
// insert product
server.post(`${secret}/insert-product`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`INSERT INTO \`products\` (product_name, description, quantity, price, stock_id, added_time) VALUES (?, ?, ?, ?, ?, ?);`, [req.body.productName, req.body.productDescription, req.body.productQuantity, req.body.productPrice, req.body.selectStock, req.body.time], function (err) {
        if (err) return res.json({error: true});

        return res.json({id: this.lastID})
    });
    db.close()
});
// delete product
server.post(`${secret}/delete-product`, (req, res) => {
    const product_id = req.body.product_id;
    const db = new sqlite3.Database(DB_LOCATION);
    db.all(`SELECT * FROM invoices WHERE products LIKE '${product_id}:%' OR products LIKE '%,${product_id}:%';`, (ierr, rows) => {
        if (rows.length < 1) {
            db.run(`DELETE FROM products WHERE product_id=?;`, [product_id], (err) => {
                return res.json({error: false});
            });
        } else {
            return res.json(rows);
        }
    });
    db.close()
});

// vendors
server.post(`${secret}/vendors`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    const limit = req.body?.limit || 50;
    const offset = req.body?.offset || 0;
    db.all(`SELECT * FROM \`vendors\` ORDER BY \`id\` DESC LIMIT ${limit} OFFSET ${offset};`, (err, rows) => {
        res.json(rows)
    })

    db.close()
});
// insert vendor
server.post(`${secret}/insert-vendor`, (req, res) => {
    const b = req.body;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`INSERT INTO vendors (name, phone, company) VALUES (?, ?, ?);`, [b.vname, b.vphone || null, b.company || null], function (err) {
        if (err) return res.json({error: true});

        return res.json({id: this.lastID})
    });
    db.close()
});
// delete vendor
server.post(`${secret}/delete-vendor`, (req, res) => {
    const id = req.body.id;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`DELETE FROM vendors WHERE id=?;`, [id], (err) => {
        if (err) {
            return res.json({error: true});
        }
        return res.json({error: false});
    });
    db.close()
});

// stocks
server.post(`${secret}/stocks`, (req, res) => {
    const db = new sqlite3.Database(DB_LOCATION);
    const limit = req.body?.limit || 50;
    const offset = req.body?.offset || 0;
    db.all(`SELECT * FROM \`stocks\` ORDER BY \`id\` DESC LIMIT ${limit} OFFSET ${offset};`, (err, rows) => {
        res.json(rows)
    })

    db.close()
});
// insert stock
server.post(`${secret}/insert-stock`, (req, res) => {
    const b = req.body;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`INSERT INTO stocks (stock_name, stock_description) VALUES (?, ?);`, [b.sname, b.sdescription || null], function (err) {
        if (err) return res.json({error: true});

        return res.json({id: this.lastID})
    });
    db.close()
});
// delete stock
server.post(`${secret}/delete-stock`, (req, res) => {
    const id = req.body.id;
    const db = new sqlite3.Database(DB_LOCATION);
    db.run(`DELETE FROM stocks WHERE id=?;`, [id], (err) => {
        if (err) {
            return res.json({error: true});
        }
        return res.json({error: false});
    });
    db.close()
});

// Start listening
server.listen(PORT, (err) => {
    console.log("Started on port "+PORT)
})