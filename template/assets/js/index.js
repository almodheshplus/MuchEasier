/**
 * @author Youssef Alomdhesh
 * @version 1.0.0
 */

const mainbody = document.getElementById("mainbody");
const loadingDiv = document.querySelector(".loading");
const tabLinks = document.querySelectorAll(".tab-links .nav-item .nav-link");

let currentTab = "Invoices";
let currentPage = 1;
let currentOffset = 0;
let fetchLimit = 2;
let allProducts = [];
let invoice_id;
const choicesJsConfig = {
    loadingText: 'جارى التحميل...',
    noResultsText: 'لا يوجد نتيجة',
    noChoicesText: 'الإختيارات فارغة',
    searchPlaceholderValue: 'البحث...',
};

// add click event for all tab links that
// removes all 'active' class from all tab links
// and adding 'active' class to the current clicked one
for (let tabLink of tabLinks) {
    tabLink.addEventListener("click", function () {
        loading.show();
        Array.from(tabLinks).forEach(e => {
            e.classList.remove("active");
        });
        this.classList.add("active");
        currentTab = this.dataset.name;
    });
}

/*
#### Global Functions
*/
const addToast = (msg, className) => {
    Toastify({
        text: msg,
        className: className,
        duration: 4000,
        gravity: "top",
        position: "center",
        close: true,
        stopOnFocus: true,
        style: {
            background: "#007bff",
        },
    }).showToast();
}

const loading = {
    show: () => {loadingDiv.style.display = 'flex';},
    hide: () => {loadingDiv.style.display = 'none';}
}

const timestampToDate = (timestamp) => {
    const d = new Date(+timestamp * 1000);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0'); // Month is 0-indexed
    const day = d.getDate().toString().padStart(2, '0');
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
}

const fatalError = (id) => {
    const m = new bootstrap.Modal('#fatalError')
    document.getElementById("fatalErrorId").innerHTML = id;
    m.show();
    loading.hide();
}

const makeTable = (head, rows) => {
    return `<table class="table table-hover">
    <thead>
        <tr>
            ${head}
        </tr>
    </thead>
    <tbody>
        ${rows}
    </tbody>
    </table>`
}

const loadStats = (stats) => {
    const e = document.createElement("div");
    e.classList.add("alert", "alert-info");
    e.innerText = `العدد الكلى: ${stats.total}`;
    mainbody.prepend(e);
}

// #### Pagination is not currently availabel
const fetchNext = (e, total_items) => {
    // onclick="fetchInvoices({limit: fetchLimit, offset: currentOffset});"
    // onclick="fetchInvoices({limit: fetchLimit, offset: currentOffset});"
    currentOffset = currentPage * fetchLimit;
    currentPage++;
}
const loadPagination = (total_items) => {
    const pagesCount = Math.ceil(total_items / fetchLimit);
    const pagination = document.createElement("div");
    pagination.innerHTML = `
    <nav class="d-flex justify-content-center align-items-center">
    <ul class="pagination">
    <li class="page-item"><a href="#" class="page-link">السابق</a></li>
    <li class="page-item"><a class="page-link" href="#" onclick="fetchNext()">التالى</a></li>
    </ul>
    </nav>`;
    mainbody.append(pagination);
}
/*
#### End Global Functions
*/

// ----------------------------------------------------

/*
#### Invoices Work
*/
// Load and Fetch invoices
function loadInvoices(invoices) {
    
    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-calendar3"></i> التاريخ</th>
            <th scope="col"><i class="bi bi-card-list"></i> الرقم المرجعى</th>
            <th scope="col"><i class="bi bi-person"></i> العميل</th>
            <th scope="col"><i class="bi bi-boxes"></i> الأصناف</th>`;
    
    invoices.forEach((e, i) => {
        rows += `
        <tr onclick="previewInvoice(${e.invoice_id});">
        <th scope="row">${i+1}</th>
        <td>${timestampToDate(e.time)}</td>
        <td>${e.time}</td>
        <td>${e.client_name}</td>
        <td>${e.products.split(",").length} صنف</td>
        </tr>
        `;
    });
          
    mainbody.innerHTML = makeTable(head, rows);
}
async function fetchInvoices(jsonBody={}) {
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/invoices", {
    method: "POST",
    body: JSON.stringify(jsonBody),
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_INVOICES_ERROR_1");
            return;
        }
        return res.json();
    }).then(res => {loadInvoices(res.table);loadStats(res.info);})
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_1"));
}
fetchInvoices();

const chooseClient = new Choices('#selectClient', {
    ...choicesJsConfig,
    placeholderValue: 'اختر العميل',
    addChoices: true,
    addItemText: (value, rawValue) => {
        return `إضغط Enter لإضافة <b>"${value}"</b>`;
    }
});
chooseClient.passedElement.element.addEventListener('addItem', function(event) {
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-client", {
        method: "POST",
        body: JSON.stringify({cname: event.detail.label}),
        headers: {
            "Content-Type": "application/json"
        }
    });
});
const loadClientsIntoSelect = () => {
    chooseClient.clearChoices(true, true);
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/clients", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_CLIENTS_ERROR_2");
            return;
        }
        return res.json()
    }).then(res => chooseClient.setChoices(res.map(x => {return {value: x.client_id, label: x.client_name}})))
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_3"));
}
const deleteProductChoice = function (elmnt) {
    if (confirm("هل أنت متأكد من حذف الصنف من الفاتورة؟")) {
        elmnt.parentElement.remove();
    }
};
const addProductChooser = () => {
    const divElmnt = document.createElement("div");
    divElmnt.classList.add("add-product-chooser");
    divElmnt.innerHTML = '<input type="number" class="form-control productCount" style="direction: rtl;" value="1" placeholder="العدد" min="1"><button class="btn btn-danger btn-sm rounded-circle delete-product-choice" onclick="deleteProductChoice(this);"><i class="bi bi-trash"></i></button>';
    const selectBox = document.createElement("select");
    selectBox.classList.add("form-select", "selectProduct");
    divElmnt.prepend(selectBox);
    const pChooser = new Choices(selectBox, {
        ...choicesJsConfig,
        placeholderValue: "اختر الصنف"
    });

    // get fresh products data when searching
    let tOut;
    pChooser.passedElement.element.addEventListener('search', function(event) {
        pChooser.clearChoices(true, true);
        // Debounce
        clearTimeout(tOut);
        tOut = setTimeout(() => {
            fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/products", {
                method: "POST",
                body: JSON.stringify({like: event.detail.value}),
                headers: {
                    "Content-Type": "application/json"
                }
            }).then(res => res.json()).then(res => {
                // console.log(res);
                pChooser.setChoices(res.table.map(x => {return {value: x.product_id, label: x.product_name};}), 'value', 'label', true);
            });
        }, 500);

        // console.log(event);
        
    });

    document.getElementById("chooseProductsContainer").append(divElmnt);
}
addProductChooser();

const deleteInovice = async (iid, checkBeforeDelete=false) => {
    if (checkBeforeDelete) {
        const deleteConfirmationInput = document.getElementById("deleteConfirmationInput");
        if (deleteConfirmationInput.value.trim().toLowerCase() !== "delete the invoice") {
            addToast("أكتب Delete The Invoice ليتم حذف الفاتورة", "bg-info");
            return;
        }
    }

    loading.show();
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/delete-invoice",{
        method: "POST",
        body: JSON.stringify({invoice_id: iid}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => res.json()).then(res => {
        if (res.error) {
            addToast("حدث خطأ، لم يتم حذف الفاتورة", "bg-danger");
        } else {
            addToast("تم حذف الفاتورة بنجاح", "bg-success");
            deleteConfirmationInput.value = "";
            document.querySelector('#invoiceDelete [data-bs-dismiss="modal"]').click();
            loading.hide();
        }
    });
    document.querySelector('[data-name="Invoices"]').click();
}
const loadInvoicePreview = (invoiceData) => {
    // console.log(invoiceData);
    const invoicePreviewModalBody = document.querySelector("#invoicePreview .modal-body");
    const tableContainer = document.createElement("div");
    const infoContainer = document.createElement("div");
    let totalPrice = 0;
    
    infoContainer.innerHTML = `<div class="row"><div class="col-md-6">
    <h4>بيانات الفاتورة:</h4>
    <div><strong>التاريخ:</strong> ${timestampToDate(invoiceData.invoice.time)}</div>
    <div><strong>الرقم المرجعى:</strong> ${invoiceData.invoice.time}</div>
    <div><strong>نوع الفاتورة:</strong> ${invoiceData.invoice.invoice_type || "غير معروف"}</div>
    </div>
    <div class="col-md-6">
    <h4>بيانات العميل:</h4>
    <div><strong>الإسم:</strong> ${invoiceData.invoice.client_name}</div>
    <div><strong>رقم الهاتف:</strong> ${invoiceData.invoice.phone || "لا يوجد"}</div>
    <div><strong>العنوان:</strong> ${invoiceData.invoice.adress || "لا يوجد"}</div>
    </div></div><hr class="hr">`;

    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-box2"></i> الصنف</th>
            <th scope="col"><i class="bi bi-question-circle"></i> الكمية</th>
            <th scope="col"><i class="bi bi-cash"></i> سعر الوحدة</th>
            <th scope="col"><i class="bi bi-cash-stack"></i> السعر الإجمالى</th>`;
    
    invoiceData.products.forEach((e, i) => {
        totalPrice += e.price * e.amount;
        rows += `
        <tr>
        <th scope="row">${i+1}</th>
        <td>${e.product_name}</td>
        <td>${e.amount} وحدة</td>
        <td>${e.price} جنيه</td>
        <td>${e.price * e.amount} جنيه</td>
        </tr>
        `;
    });

    tableContainer.innerHTML = makeTable(head, rows)+`<hr class="hr"><div class="alert alert-info"><strong>السعر الإجمالى للفاتورة: ${totalPrice} جنيه</strong></div>`;
    invoicePreviewModalBody.innerHTML = "";
    invoicePreviewModalBody.append(infoContainer);
    invoicePreviewModalBody.append(tableContainer);
}
const previewInvoice = async (iid) => {
    loading.show();
    invoice_id = iid;

    // get invoice info
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/preview-invoice", {
        method: "POST",
        body: JSON.stringify({invoice_id: iid}),
        headers: {
            "content-type": "application/json"
        }
    }).then(res => res.json()).then((res) => {
        loadInvoicePreview(res);
    });
    
    // show invoice preview modal
    new bootstrap.Modal('#invoicePreview').show();

    loading.hide();
}
const createInvoice = async (elmnt) => {
    const client = document.getElementById("selectClient").value;
    const productSelectContainer = document.querySelectorAll("#chooseProductsContainer .add-product-chooser");
    let products = [];

    // check if there is a client or not
    if (!client) {
        addToast("يجب اختيار العميل أولاً", "bg-danger");
        return;
    }

    if (productSelectContainer.length < 1) {addToast("يجب أن تحتوى الفاتورة على صنف واحد على الأقل", "bg-danger");return;}

    for (const elmnt of productSelectContainer) {
        const productId = elmnt.querySelector(".selectProduct").value;
        const pAmount = elmnt.querySelector(".productCount").value;
        if (!productId || pAmount < 1) {
            addToast("لا يمكن ترك الصنف فارغاً", "bg-danger");
            return;
        }
        products.push({id: productId, amount:pAmount});
    }
    
    // show loading before send the invoice
    loading.show();

    // Store the invoice in the database
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-invoice", {
        method: "POST",
        body: JSON.stringify({
            client: client,
            products: products.map(x => x.id+":"+x.amount).join(","),
            time: Math.trunc(Date.now() / 1000) // timestamp in seconds
        }),
        headers: {
            "Content-type": "application/json"
        }
    }).then(res => res.json()).then(res => invoice_id = res.invoice_id);

    loading.hide();

    // close add invoice modal
    document.querySelector('#closeAddInvoiceModal').click();

    previewInvoice(invoice_id);
}
const printInvoice = () => {
    window.electronAPI.printInvoice(invoice_id);
    // IMPORTANT Note: ChoicesJs search doesn't work on chromium
    // which is a serious problem
}
/*
#### End Invoices Work
*/

// ----------------------------------------------------

/*
#### Products Work
*/
const chooseStock = new Choices('#selectStock', {
    ...choicesJsConfig,
    placeholderValue: 'اختر المخزن',
});
const loadStocksIntoSelect = () => {
    chooseStock.clearChoices(true, true);
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/stocks", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_STOCKS_ERROR_1");
            return;
        }
        return res.json()
    }).then(res => chooseStock.setChoices(res.map(x => {return {value: x.id, label: x.stock_name}})))
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_5"));
}
// Load an Fetch products
function loadProducts(products) {
    
    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-box2"></i> الصنف</th>
            <th scope="col"><i class="bi bi-card-text"></i> الوصف</th>
            <th scope="col"><i class="bi bi-bounding-box"></i> المخزن</th>
            <th scope="col"><i class="bi bi-cash"></i> سعر الوحدة</th>
            <th scope="col"><i class="bi bi-boxes"></i> الكمية فى المخزن</th>
            <th scope="col"><i class="bi bi-cash-stack"></i> إجمالى السعر</th>
            <th scope="col"><i class="bi bi-calendar-week"></i> تاريخ الإضافة</th>
            <th scope="col"><i class="bi bi-gear-wide-connected"></i> الإجراءات</th>`;
    
    products.forEach((e, i) => {
        rows += `
        <tr>
        <th scope="row">${i+1}</th>
        <td>${e.product_name}</td>
        <td>${e.description}</td>
        <td>${e.stock_name}</td>
        <td>${e.price} جنيه</td>
        <td>${e.quantity}</td>
        <td>${e.quantity * e.price} جنيه</td>
        <td>${timestampToDate(e.added_time)}</td>
        <td>
        <button class="btn btn-danger btn-sm rounded-circle" onclick="deleteProduct(${e.product_id});"><i class="bi bi-trash"></i></button>
        </td>
        </tr>
        `;
    });
          
    mainbody.innerHTML = makeTable(head, rows);
}
async function fetchProducts(jsonBody={}) {
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/products", {
    method: "POST",
    body: JSON.stringify(jsonBody),
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_PRODUCTS_ERROR_1");
            return;
        }
        return res.json();
    }).then(res => {loadProducts(res.table);loadStats(res.info);})
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_4"));
}
const createProduct = async (e) => {
    let productName = document.querySelector("#productName");
    let productDescription = document.querySelector("#productDescription");
    let productQuantity = document.querySelector("#productQuantity");
    let productPrice = document.querySelector("#productPrice");
    let selectStock = document.querySelector("#selectStock");

    if (!productName.value.trim() || !productQuantity.value.trim() || !productPrice.value.trim() || !selectStock.value.trim()) {
        addToast("يجب إضافة إسم الصنف و الكمية والسعر والمخزن", "bg-danger");
        return;
    }

    loading.show();

    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-product", {
    method: "POST",
    body: JSON.stringify({
        productName: productName.value.trim(),
        productDescription: productDescription.value.trim(),
        productQuantity: productQuantity.value.trim(),
        productPrice: productPrice.value.trim(),
        selectStock: selectStock.value.trim(),
        time: Math.trunc(Date.now() / 1000)
    }),
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_PRODUCTS_ERROR_2");
            return;
        }
        // hide loading
        return res.json();
    }).then(res => {
        if (res.error !== undefined) {
            addToast("لم يتم الإضافة، ربما السبب هو وجود هذا الصنف بالفعل", "bg-danger");
        } else {
            addToast("تم إضافة الصنف", "bg-success");
            productName.value = "";
            productDescription.value = "";
            productQuantity.value = "";
            productPrice.value = "";
        }
    })

}
const deleteProduct = (pid) => {
    const confirmDelete = confirm("هل أنت متأكد من حذف الصنف؟\nلن تستطيع إستعادة الصنف بعد الحذف.");
    if (!confirmDelete) {
        return;
    }

    loading.show();
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/delete-product", {
        method: "POST",
        body: JSON.stringify({product_id: pid}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("DELETE_PRODUCT_ERROR");
            return;
        }
        return res.json();
    }).then(res => {
        // console.log(res);
        if (res.error !== undefined) {
            // it means that the is no invoice connected to that product
            addToast("تم حذف الصنف بنجاح", "bg-success");
            fetchProducts();
            return;
        }
        // if there is invoices connected to that product
        addToast("لم يتم حذف الصنف بسبب وجوده فى فاتورة أو أكثر", "bg-danger");
    });
}
// /Load and Fetch products
/*
#### End Products Work
*/

// ----------------------------------------------------

/*
#### Clients Work
*/
function loadClients(clients) {
    
    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-person-vcard"></i> الإسم</th>
            <th scope="col"><i class="bi bi-telephone"></i> رقم الهاتف</th>
            <th scope="col"><i class="bi bi-signpost"></i> العنوان</th>
            <th scope="col"><i class="bi bi-gear-wide-connected"></i> الإجراءات</th>`;
    
    clients.forEach((e, i) => {
        rows += `
        <tr>
        <th scope="row">${i+1}</th>
        <td>${e.client_name}</td>
        <td>${e.phone || "لا يوجد"}</td>
        <td>${e.address || "لا يوجد"}</td>
        <td>
        <button class="btn btn-danger btn-sm rounded-circle" onclick="deleteClient(${e.client_id});"><i class="bi bi-trash"></i></button>
        </td>
        </tr>
        `
    });
          
    mainbody.innerHTML = makeTable(head, rows);
}
async function fetchClients() {
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/clients", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_CLIENTS_ERROR_1");
            return;
        }
        return res.json()
    }).then(res => loadClients(res))
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_2"));
}
const addClient = async (elmnt) => {
    const clientName = document.getElementById("clientName");
    const clientPhone = document.getElementById("clientPhone");
    const clientAddress = document.getElementById("clientAddress");

    if (!clientName.value.trim()) {
        addToast("يجب أن عدم ترك إسم العميل فارغ", "bg-danger");
        return;
    }
    
    if (clientPhone.value.trim() && !/^[\d]{11}$/.test(clientPhone.value.trim())) {
        addToast("يجب أن يكون رقم الهاتف 11 رقم فقط ( مثال: 01100000000 )", "bg-danger");
        return;
    }

    loading.show();
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-client", {
        method: "POST",
        body: JSON.stringify({cname: clientName.value.trim(), cphone: clientPhone.value.trim(), caddress: clientAddress.value.trim()}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("CREATE_CLIENT_ERROR");
            return;
        }
        return res.json()
    }).then(r => {
        if (r.error) {
            addToast("لم يتم إضافة العميل، من الممكن ان يكون الأسم موجود بالفعل", "bg-danger");
            return;
        }

        addToast("تم إضافة العميل بنجاح", "bg-success");
        document.querySelector('#addClient [data-bs-dismiss="modal"]').click();
        clientName.value = "";
        clientPhone.value = "";
        clientAddress.value = "";
    })

    // Note: confirm makes choicesJS not proper working
    // you can see it when searching using choicesJS
}
const deleteClient = (id) => {
    const confirmDelete = confirm("هل تريد حذف هذا العميل؟");
    if (!confirmDelete) {
        return;
    }

    loading.show();
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/delete-client", {
        method: "POST",
        body: JSON.stringify({client_id: id}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("DELETE_CLIENT_ERROR");
            return;
        }
        return res.json();
    }).then(res => {
        // console.log(res);
        if (res.error) {
            addToast("لم يتم حذف العميل", "bg-danger");
            return;
        }
        addToast("تم حذف العميل بنجاح", "bg-success");
        fetchClients();
    });
}
/*
#### End Clients Work
*/

// ----------------------------------------------------

/*
#### Vendors Work
*/
function loadVendors(vendors) {
    
    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-person-vcard"></i> الإسم</th>
            <th scope="col"><i class="bi bi-telephone"></i> رقم الهاتف</th>
            <th scope="col"><i class="bi bi-building"></i> الشركة</th>
            <th scope="col"><i class="bi bi-gear-wide-connected"></i> الإجراءات</th>`;
    
    vendors.forEach((e, i) => {
        rows += `
        <tr>
        <th scope="row">${i+1}</th>
        <td>${e.name}</td>
        <td>${e.phone || "لا يوجد"}</td>
        <td>${e.company || "لا يوجد"}</td>
        <td>
        <button class="btn btn-danger btn-sm rounded-circle" onclick="deleteVendor(${e.id});"><i class="bi bi-trash"></i></button>
        </td>
        </tr>
        `
    });
          
    mainbody.innerHTML = makeTable(head, rows);
}
async function fetchVendors() {
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/vendors", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_VENDORS_ERROR");
            return;
        }
        return res.json()
    }).then(res => loadVendors(res))
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_6"));
}
const addVendor = async (elmnt) => {
    const vendorName = document.getElementById("vendorName");
    const vendorPhone = document.getElementById("vendorPhone");
    const vendorCompany = document.getElementById("vendorCompany");

    if (!vendorName.value.trim()) {
        addToast("يجب أن عدم ترك إسم المُورد فارغ", "bg-danger");
        return;
    }
    
    if (vendorPhone.value.trim() && !/^[\d]{11}$/.test(vendorPhone.value.trim())) {
        addToast("يجب أن يكون رقم الهاتف 11 رقم فقط ( مثال: 01100000000 )", "bg-danger");
        return;
    }

    loading.show();
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-vendor", {
        method: "POST",
        body: JSON.stringify({vname: vendorName.value.trim(), vphone: vendorPhone.value.trim(), company: vendorCompany.value.trim()}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("CREATE_VENDOR_ERROR");
            return;
        }
        return res.json()
    }).then(r => {
        if (r.error) {
            addToast("لم يتم إضافة المُورد، من الممكن ان يكون الأسم موجود بالفعل", "bg-danger");
            return;
        }

        addToast("تم إضافة المُورد بنجاح", "bg-success");
        document.querySelector('#addVendor [data-bs-dismiss="modal"]').click();
        vendorName.value = "";
        vendorPhone.value = "";
        vendorCompany.value = "";
    })

    // Note: confirm makes choicesJS not proper working
    // you can see it when searching using choicesJS
}
const deleteVendor = (id) => {
    const confirmDelete = confirm("هل تريد حذف هذا المورد؟");
    if (!confirmDelete) {
        return;
    }

    loading.show();
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/delete-vendor", {
        method: "POST",
        body: JSON.stringify({id: id}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("DELETE_VENDOR_ERROR");
            return;
        }
        return res.json();
    }).then(res => {
        // console.log(res);
        if (res.error) {
            addToast("لم يتم حذف المورد", "bg-danger");
            return;
        }
        addToast("تم حذف المورد بنجاح", "bg-success");
        fetchVendors();
    });
}
/*
#### End Vendors Work
*/

// ----------------------------------------------------

/*
#### Stocks Work
*/
function loadStocks(stocks) {
    
    let rows = "";
    let head = `<th scope="col">#</th>
            <th scope="col"><i class="bi bi-archive"></i> المخزن</th>
            <th scope="col"><i class="bi bi-newspaper"></i> الوصف</th>
            <th scope="col"><i class="bi bi-gear-wide-connected"></i> الإجراءات</th>`;
    
    stocks.forEach((e, i) => {
        rows += `
        <tr>
        <th scope="row">${i+1}</th>
        <td>${e.stock_name}</td>
        <td>${e.stock_description || "لا يوجد"}</td>
        <td>
        <button class="btn btn-danger btn-sm rounded-circle" onclick="deleteStock(${e.id});"><i class="bi bi-trash"></i></button>
        </td>
        </tr>
        `
    });
          
    mainbody.innerHTML = makeTable(head, rows);
}
async function fetchStocks() {
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/stocks", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("FETCH_STOCKS_ERROR");
            return;
        }
        return res.json()
    }).then(res => loadStocks(res))
    .catch(e => fatalError("ERROR_SERVER_MAYBE_DOWN_7"));
}
const addStock = async (elmnt) => {
    const stockName = document.getElementById("stockName");
    const stockDescription = document.getElementById("stockDescription");

    if (!stockName.value.trim()) {
        addToast("يجب أن عدم ترك المخزن فارغ", "bg-danger");
        return;
    }
    
    loading.show();
    await fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/insert-stock", {
        method: "POST",
        body: JSON.stringify({sname: stockName.value.trim(), sdescription: stockDescription.value.trim()}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        // hide loading
        loading.hide();
        if (!res.ok) {
            fatalError("CREATE_STOCK_ERROR");
            return;
        }
        return res.json()
    }).then(r => {
        if (r.error) {
            addToast("لم يتم إضافة المخزن، من الممكن ان يكون موجود بالفعل", "bg-danger");
            return;
        }

        addToast("تم إضافة المخزن بنجاح", "bg-success");
        document.querySelector('#addStock [data-bs-dismiss="modal"]').click();
        stockName.value = "";
        stockDescription.value = "";
    })

    // Note: confirm makes choicesJS not proper working
    // you can see it when searching using choicesJS
}
const deleteStock = (id) => {
    const confirmDelete = confirm("هل تريد حذف هذا المخزن؟");
    if (!confirmDelete) {
        return;
    }

    loading.show();
    fetch("http://localhost:3000/H6YunXsde4_7C53d4HH986_j8jm_s2/delete-stock", {
        method: "POST",
        body: JSON.stringify({id: id}),
        headers: {
            "Content-Type": "application/json"
        }
    }).then(res => {
        loading.hide();
        if (!res.ok) {
            fatalError("DELETE_STOCK_ERROR");
            return;
        }
        return res.json();
    }).then(res => {
        // console.log(res);
        if (res.error) {
            addToast("لم يتم حذف المخزن", "bg-danger");
            return;
        }
        addToast("تم حذف المخزن بنجاح", "bg-success");
        fetchStocks();
    });
}
/*
#### End Stocks Work
*/