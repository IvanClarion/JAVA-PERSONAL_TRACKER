(() => {
    "use strict";

    const STORAGE_KEY = "personal_expense_tracker_web_v1";
    const CATEGORY_COLORS = {
        Food: "#f59e0b",
        Transport: "#0284c7",
        Bills: "#ef4444",
        Groceries: "#16a34a",
        Personal: "#9333ea",
        Other: "#64748b"
    };

    const currencyFormatter = new Intl.NumberFormat("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    // DOM Elements
    const expenseForm = document.getElementById("expenseForm");
    const txtProductName = document.getElementById("txtProductName");
    const cmbCategory = document.getElementById("cmbCategory");
    const txtCostPrice = document.getElementById("txtCostPrice");
    const txtQuantity = document.getElementById("txtQuantity");
    const txtDate = document.getElementById("txtDate");
    const btnQtyMinus = document.getElementById("btnQtyMinus");
    const btnQtyPlus = document.getElementById("btnQtyPlus");
    const lblLivePreview = document.getElementById("lblLivePreview");
    const formError = document.getElementById("formError");
    const editingBadge = document.getElementById("editingBadge");

    const btnAdd = document.getElementById("btnAdd");
    const btnUpdate = document.getElementById("btnUpdate");
    const btnDelete = document.getElementById("btnDelete");
    const btnClear = document.getElementById("btnClear");

    const txtSearch = document.getElementById("txtSearch");
    const cmbFilterCategory = document.getElementById("cmbFilterCategory");
    const expenseTableBody = document.getElementById("expenseTableBody");
    const emptyState = document.getElementById("emptyState");
    const lblGrandTotal = document.getElementById("lblGrandTotal");

    const kpiGrandTotal = document.getElementById("kpiGrandTotal");
    const kpiFilterHint = document.getElementById("kpiFilterHint");
    const kpiRecordCount = document.getElementById("kpiRecordCount");
    const kpiTotalItems = document.getElementById("kpiTotalItems");
    const kpiTopCategory = document.getElementById("kpiTopCategory");
    const kpiTopCategoryAmount = document.getElementById("kpiTopCategoryAmount");
    const kpiAvgExpense = document.getElementById("kpiAvgExpense");
    const categoryBar = document.getElementById("categoryBar");
    const categoryLegend = document.getElementById("categoryLegend");

    const btnExportCsv = document.getElementById("btnExportCsv");
    const btnExportSql = document.getElementById("btnExportSql");
    const btnResetDemo = document.getElementById("btnResetDemo");

    const confirmModal = document.getElementById("confirmModal");
    const modalMessage = document.getElementById("modalMessage");
    const btnModalCancel = document.getElementById("btnModalCancel");
    const btnModalConfirm = document.getElementById("btnModalConfirm");
    const toastEl = document.getElementById("toast");

    // Application State
    let expenses = [];
    let nextId = 1;
    let selectedId = null;
    let toastTimer = null;

    function getTodayIso() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function formatPeso(amount) {
        const safeAmount = Number.isFinite(amount) ? amount : 0;
        return `₱${currencyFormatter.format(safeAmount)}`;
    }

    function computeTotalCost(costPrice, quantity) {
        return Math.round(costPrice * quantity * 100) / 100;
    }

    function getDefaultSeedData() {
        const today = getTodayIso();
        return [
            {
                id: 1,
                product_name: "Iced Coffee",
                category: "Food",
                cost_price: 85.00,
                quantity: 1,
                expense_date: today
            },
            {
                id: 2,
                product_name: "Notebook Pack",
                category: "Personal",
                cost_price: 45.50,
                quantity: 3,
                expense_date: today
            }
        ];
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                expenses = getDefaultSeedData();
                nextId = 3;
                saveState();
                return;
            }
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.expenses)) {
                expenses = parsed.expenses;
                const maxId = expenses.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
                nextId = Math.max(Number(parsed.nextId) || 1, maxId + 1);
            } else {
                expenses = getDefaultSeedData();
                nextId = 3;
                saveState();
            }
        } catch {
            expenses = getDefaultSeedData();
            nextId = 3;
            saveState();
        }
    }

    function saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ expenses, nextId }));
    }

    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.remove("hidden");
        if (toastTimer) {
            clearTimeout(toastTimer);
        }
        toastTimer = setTimeout(() => {
            toastEl.classList.add("hidden");
        }, 2600);
    }

    function showFormError(message) {
        formError.textContent = message;
        formError.classList.remove("hidden");
    }

    function clearFormError() {
        formError.textContent = "";
        formError.classList.add("hidden");
    }

    // Strict number-only sanitizers (blocks letters & invalid input on typing/paste)
    function sanitizeDecimalInput(value) {
        const cleaned = value.replace(/[^0-9.]/g, "");
        const firstDot = cleaned.indexOf(".");
        if (firstDot === -1) {
            return cleaned;
        }
        const intPart = cleaned.slice(0, firstDot);
        const decPart = cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
        return `${intPart}.${decPart}`;
    }

    function sanitizeIntegerInput(value) {
        return value.replace(/[^0-9]/g, "");
    }

    function updateLivePreview() {
        const costText = txtCostPrice.value.trim();
        const qtyText = txtQuantity.value.trim();
        if (!costText || costText === "." || !qtyText) {
            lblLivePreview.textContent = "₱0.00";
            return;
        }
        const cost = Number(costText);
        const qty = Number.parseInt(qtyText, 10);
        if (!Number.isFinite(cost) || cost < 0 || !Number.isInteger(qty) || qty < 0) {
            lblLivePreview.textContent = "₱0.00";
            return;
        }
        lblLivePreview.textContent = formatPeso(computeTotalCost(cost, qty));
    }

    function updateActionButtons() {
        const hasSelection = selectedId !== null;
        btnUpdate.disabled = !hasSelection;
        btnDelete.disabled = !hasSelection;
        if (hasSelection) {
            editingBadge.textContent = `Editing #${selectedId}`;
            editingBadge.classList.remove("hidden");
        } else {
            editingBadge.classList.add("hidden");
        }
    }

    function clearForm() {
        selectedId = null;
        txtProductName.value = "";
        cmbCategory.value = "Food";
        txtCostPrice.value = "";
        txtQuantity.value = "1";
        txtDate.value = getTodayIso();
        clearFormError();
        updateLivePreview();
        updateActionButtons();
        renderTable();
    }

    function populateForm(expense) {
        selectedId = expense.id;
        txtProductName.value = expense.product_name;
        cmbCategory.value = expense.category;
        txtCostPrice.value = Number(expense.cost_price).toFixed(2);
        txtQuantity.value = String(expense.quantity);
        txtDate.value = expense.expense_date;
        clearFormError();
        updateLivePreview();
        updateActionButtons();
        renderTable();
    }

    function validateAndReadForm() {
        clearFormError();

        const productName = txtProductName.value.trim();
        if (!productName) {
            showFormError("Product Name is required.");
            txtProductName.focus();
            return null;
        }

        const category = cmbCategory.value;

        const costText = txtCostPrice.value.trim();
        const costPrice = costText && costText !== "." ? Number(costText) : NaN;
        if (!Number.isFinite(costPrice) || costPrice < 0) {
            showFormError("Please enter a valid non-negative Cost Price.");
            txtCostPrice.focus();
            return null;
        }

        const quantity = Number.parseInt(txtQuantity.value.trim(), 10);
        if (!Number.isInteger(quantity) || quantity <= 0) {
            showFormError("Please enter a valid Quantity (1 or greater).");
            txtQuantity.focus();
            return null;
        }

        const expenseDate = txtDate.value.trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
            showFormError("Please select a valid Expense Date from the calendar.");
            txtDate.focus();
            return null;
        }

        return {
            product_name: productName,
            category,
            cost_price: Math.round(costPrice * 100) / 100,
            quantity,
            expense_date: expenseDate
        };
    }

    function getFilteredExpenses() {
        const selectedCategory = cmbFilterCategory.value;
        const searchQuery = txtSearch.value.trim().toLowerCase();

        return expenses
            .filter((item) => {
                const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
                const matchesSearch = !searchQuery || item.product_name.toLowerCase().includes(searchQuery);
                return matchesCategory && matchesSearch;
            })
            .sort((a, b) => {
                if (a.expense_date !== b.expense_date) {
                    return b.expense_date.localeCompare(a.expense_date);
                }
                return b.id - a.id;
            });
    }

    function renderSummary(filtered) {
        const grandTotal = filtered.reduce(
            (sum, item) => sum + computeTotalCost(item.cost_price, item.quantity),
            0
        );
        const totalQty = filtered.reduce((sum, item) => sum + item.quantity, 0);
        const avg = filtered.length > 0 ? grandTotal / filtered.length : 0;

        kpiGrandTotal.textContent = formatPeso(grandTotal);
        lblGrandTotal.textContent = `Grand Total: ${formatPeso(grandTotal)}`;

        const activeCategory = cmbFilterCategory.value;
        kpiFilterHint.textContent = activeCategory === "All"
            ? "All categories"
            : `Filtered by ${activeCategory}`;

        kpiRecordCount.textContent = String(filtered.length);
        kpiTotalItems.textContent = `${totalQty} total item${totalQty === 1 ? "" : "s"}`;
        kpiAvgExpense.textContent = `Avg: ${formatPeso(avg)}`;

        // Category totals
        const totalsByCategory = {};
        for (const item of filtered) {
            const total = computeTotalCost(item.cost_price, item.quantity);
            totalsByCategory[item.category] = (totalsByCategory[item.category] || 0) + total;
        }

        const sortedCategories = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
        if (sortedCategories.length > 0) {
            kpiTopCategory.textContent = sortedCategories[0][0];
            kpiTopCategoryAmount.textContent = `${formatPeso(sortedCategories[0][1])} spent`;
        } else {
            kpiTopCategory.textContent = "—";
            kpiTopCategoryAmount.textContent = "₱0.00 spent";
        }

        // Render visual category share bar
        categoryBar.innerHTML = "";
        categoryLegend.innerHTML = "";
        if (grandTotal > 0) {
            for (const [category, amount] of sortedCategories) {
                const pct = (amount / grandTotal) * 100;
                const seg = document.createElement("div");
                seg.className = "category-bar-segment";
                seg.style.width = `${pct}%`;
                seg.style.backgroundColor = CATEGORY_COLORS[category] || "#64748b";
                seg.title = `${category}: ${formatPeso(amount)} (${pct.toFixed(1)}%)`;
                categoryBar.appendChild(seg);

                const legend = document.createElement("span");
                legend.className = "legend-item";
                legend.innerHTML = `<span class="legend-dot" style="background:${CATEGORY_COLORS[category] || "#64748b"}"></span>${category} ${Math.round(pct)}%`;
                categoryLegend.appendChild(legend);
            }
        }
    }

    function renderTable() {
        const filtered = getFilteredExpenses();
        expenseTableBody.innerHTML = "";

        if (filtered.length === 0) {
            emptyState.classList.remove("hidden");
        } else {
            emptyState.classList.add("hidden");
            for (const item of filtered) {
                const totalCost = computeTotalCost(item.cost_price, item.quantity);
                const tr = document.createElement("tr");
                if (item.id === selectedId) {
                    tr.classList.add("selected");
                }

                const tdId = document.createElement("td");
                tdId.className = "col-center";
                tdId.textContent = String(item.id);

                const tdName = document.createElement("td");
                tdName.textContent = item.product_name;

                const tdCategory = document.createElement("td");
                const pill = document.createElement("span");
                pill.className = `category-pill cat-${item.category}`;
                pill.textContent = item.category;
                tdCategory.appendChild(pill);

                const tdPrice = document.createElement("td");
                tdPrice.className = "col-right";
                tdPrice.textContent = `₱${Number(item.cost_price).toFixed(2)}`;

                const tdQty = document.createElement("td");
                tdQty.className = "col-center";
                tdQty.textContent = String(item.quantity);

                const tdTotal = document.createElement("td");
                tdTotal.className = "col-right total-cell";
                tdTotal.textContent = formatPeso(totalCost);

                const tdDate = document.createElement("td");
                tdDate.className = "col-center";
                tdDate.textContent = item.expense_date;

                tr.append(tdId, tdName, tdCategory, tdPrice, tdQty, tdTotal, tdDate);
                tr.addEventListener("click", () => populateForm(item));
                expenseTableBody.appendChild(tr);
            }
        }

        renderSummary(filtered);
    }

    function addExpense(event) {
        event.preventDefault();
        const input = validateAndReadForm();
        if (!input) {
            return;
        }
        expenses.push({ id: nextId++, ...input });
        saveState();
        clearForm();
        showToast("Expense added successfully.");
    }

    function updateExpense() {
        if (selectedId === null) {
            showFormError("Select an expense row from the table to update.");
            return;
        }
        const input = validateAndReadForm();
        if (!input) {
            return;
        }
        const idx = expenses.findIndex((item) => item.id === selectedId);
        if (idx === -1) {
            showFormError("Selected expense no longer exists.");
            return;
        }
        expenses[idx] = { id: selectedId, ...input };
        saveState();
        clearForm();
        showToast("Expense updated successfully.");
    }

    function openDeleteModal() {
        if (selectedId === null) {
            return;
        }
        const target = expenses.find((item) => item.id === selectedId);
        const label = target ? `"${target.product_name}" (ID #${selectedId})` : `ID #${selectedId}`;
        modalMessage.textContent = `Are you sure you want to delete expense ${label}?`;
        confirmModal.classList.remove("hidden");
    }

    function closeDeleteModal() {
        confirmModal.classList.add("hidden");
    }

    function confirmDeleteExpense() {
        if (selectedId === null) {
            closeDeleteModal();
            return;
        }
        expenses = expenses.filter((item) => item.id !== selectedId);
        saveState();
        closeDeleteModal();
        clearForm();
        showToast("Expense deleted successfully.");
    }

    function downloadFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function exportCsv() {
        const rows = getFilteredExpenses();
        const headers = ["id", "product_name", "category", "cost_price", "quantity", "total_cost", "expense_date"];
        const lines = [headers.join(",")];
        for (const item of rows) {
            const total = computeTotalCost(item.cost_price, item.quantity).toFixed(2);
            const escapedName = `"${item.product_name.replace(/"/g, '""')}"`;
            lines.push([
                item.id,
                escapedName,
                item.category,
                Number(item.cost_price).toFixed(2),
                item.quantity,
                total,
                item.expense_date
            ].join(","));
        }
        downloadFile(`expenses-${getTodayIso()}.csv`, lines.join("\n"), "text/csv;charset=utf-8");
        showToast(`Exported ${rows.length} record(s) to CSV.`);
    }

    function exportSql() {
        const rows = getFilteredExpenses();
        const lines = [
            "USE personal_expense_db;",
            "-- Generated from Personal Expense Tracker (Web Edition)",
            "-- Note: total_cost is omitted because it is a GENERATED ALWAYS column in MySQL."
        ];
        if (rows.length > 0) {
            lines.push("INSERT INTO expenses (product_name, category, cost_price, quantity, expense_date) VALUES");
            const values = rows.map((item) => {
                const name = item.product_name.replace(/'/g, "''");
                const category = item.category.replace(/'/g, "''");
                return `    ('${name}', '${category}', ${Number(item.cost_price).toFixed(2)}, ${item.quantity}, '${item.expense_date}')`;
            });
            lines.push(`${values.join(",\n")};`);
        }
        downloadFile(`expenses-${getTodayIso()}.sql`, lines.join("\n"), "text/sql;charset=utf-8");
        showToast(`Exported ${rows.length} record(s) to MySQL SQL.`);
    }

    function resetSampleData() {
        expenses = getDefaultSeedData();
        nextId = 3;
        saveState();
        cmbFilterCategory.value = "All";
        txtSearch.value = "";
        clearForm();
        showToast("Sample data restored.");
    }

    // Event Wiring
    txtCostPrice.addEventListener("input", () => {
        const sanitized = sanitizeDecimalInput(txtCostPrice.value);
        if (txtCostPrice.value !== sanitized) {
            txtCostPrice.value = sanitized;
        }
        updateLivePreview();
    });

    txtQuantity.addEventListener("input", () => {
        const sanitized = sanitizeIntegerInput(txtQuantity.value);
        if (txtQuantity.value !== sanitized) {
            txtQuantity.value = sanitized;
        }
        updateLivePreview();
    });

    txtQuantity.addEventListener("blur", () => {
        const parsed = Number.parseInt(txtQuantity.value.trim(), 10);
        if (!Number.isInteger(parsed) || parsed < 1) {
            txtQuantity.value = "1";
            updateLivePreview();
        }
    });

    btnQtyMinus.addEventListener("click", () => {
        const current = Number.parseInt(txtQuantity.value.trim(), 10) || 1;
        txtQuantity.value = String(Math.max(1, current - 1));
        updateLivePreview();
    });

    btnQtyPlus.addEventListener("click", () => {
        const current = Number.parseInt(txtQuantity.value.trim(), 10) || 0;
        txtQuantity.value = String(Math.min(999999, current + 1));
        updateLivePreview();
    });

    // Prevent manual typing in date input so calendar picker is used
    txtDate.addEventListener("keydown", (event) => {
        if (event.key !== "Tab" && event.key !== "Enter") {
            event.preventDefault();
        }
    });

    txtDate.addEventListener("click", () => {
        if (typeof txtDate.showPicker === "function") {
            try {
                txtDate.showPicker();
            } catch {
                // Fallback to native browser date control behavior
            }
        }
    });

    expenseForm.addEventListener("submit", addExpense);
    btnUpdate.addEventListener("click", updateExpense);
    btnDelete.addEventListener("click", openDeleteModal);
    btnClear.addEventListener("click", clearForm);

    cmbFilterCategory.addEventListener("change", renderTable);
    txtSearch.addEventListener("input", renderTable);

    btnExportCsv.addEventListener("click", exportCsv);
    btnExportSql.addEventListener("click", exportSql);
    btnResetDemo.addEventListener("click", resetSampleData);

    btnModalCancel.addEventListener("click", closeDeleteModal);
    btnModalConfirm.addEventListener("click", confirmDeleteExpense);
    confirmModal.addEventListener("click", (event) => {
        if (event.target === confirmModal) {
            closeDeleteModal();
        }
    });

    // Initialize
    loadState();
    txtDate.value = getTodayIso();
    updateLivePreview();
    updateActionButtons();
    renderTable();
})();
