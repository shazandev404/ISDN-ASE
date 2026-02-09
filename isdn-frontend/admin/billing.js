(function () {
    const msg = document.getElementById("msg");
    const btnLogout = document.getElementById("btnLogout");
    const btnRefresh = document.getElementById("btnRefresh");

    const tabInv = document.getElementById("tabInv");
    const tabPay = document.getElementById("tabPay");
    const tabHint = document.getElementById("tabHint");
    const viewInv = document.getElementById("viewInv");
    const viewPay = document.getElementById("viewPay");

    const kIssued = document.getElementById("kIssued");
    const kPaid = document.getElementById("kPaid");
    const kOut = document.getElementById("kOut");
    const kRev = document.getElementById("kRev");

    const invStatus = document.getElementById("invStatus");
    const invFrom = document.getElementById("invFrom");
    const invTo = document.getElementById("invTo");
    const invMsg = document.getElementById("invMsg");
    const invBody = document.getElementById("invBody");
    const expInv = document.getElementById("expInv");

    const detailHint = document.getElementById("detailHint");
    const invDetail = document.getElementById("invDetail");
    const detailPays = document.getElementById("detailPays");

    const payStatus = document.getElementById("payStatus");
    const payMethod = document.getElementById("payMethod");
    const payFrom = document.getElementById("payFrom");
    const payMsg = document.getElementById("payMsg");
    const payBody = document.getElementById("payBody");
    const expPay = document.getElementById("expPay");

    let invoices = [];
    let payments = [];

    function setMsg(t, isErr = false) {
        msg.textContent = t || "";
        msg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setInvMsg(t, isErr = false) {
        invMsg.textContent = t || "";
        invMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setPayMsg(t, isErr = false) {
        payMsg.textContent = t || "";
        payMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function money(n) {
        const x = Number(n || 0);
        return x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function dt(v) {
        return v ? new Date(v).toLocaleString() : "-";
    }
    function downloadCSV(filename, rows) {
        const esc = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
        const csv = rows.map(r => r.map(esc).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
    }

    async function guardAdminOrHo() {
        const token = getToken();
        if (!token) { location.href = "../index.html"; return false; }
        const me = await apiFetch("/me").catch(() => null);
        const role = me?.data?.user?.role;
        if (role !== "ADMIN" && role !== "HO_STAFF") { clearToken(); location.href = "../index.html"; return false; }
        return true;
    }

    function showTab(which) {
        const inv = which === "inv";
        viewInv.classList.toggle("hidden", !inv);
        viewPay.classList.toggle("hidden", inv);
        tabHint.textContent = inv ? "Invoices" : "Payments";
    }

    tabInv.addEventListener("click", async () => { showTab("inv"); await loadInvoices(); });
    tabPay.addEventListener("click", async () => { showTab("pay"); await loadPayments(); });

    btnLogout.addEventListener("click", () => { clearToken(); location.href = "../index.html"; });

    btnRefresh.addEventListener("click", async () => {
        await loadSummary();
        if (!viewInv.classList.contains("hidden")) await loadInvoices();
        if (!viewPay.classList.contains("hidden")) await loadPayments();
    });

    async function loadSummary() {
        const res = await apiFetch("/billing/summary?days=30");
        kIssued.textContent = String(res.data.invoices_issued);
        kPaid.textContent = String(res.data.invoices_paid);
        kOut.textContent = String(res.data.invoices_outstanding);
        kRev.textContent = "LKR " + money(res.data.revenue);
    }

    async function loadInvoices() {
        try {
            const qs = new URLSearchParams();
            if (invStatus.value) qs.set("status", invStatus.value);
            if (invFrom.value.trim()) qs.set("from", invFrom.value.trim());
            if (invTo.value.trim()) qs.set("to", invTo.value.trim());
            qs.set("limit", "50");

            setInvMsg("Loading invoices...");
            const res = await apiFetch(`/billing/invoices?${qs.toString()}`);
            invoices = res.data || [];

            invBody.innerHTML = invoices.map(x => `
        <tr>
          <td>${x.invoice_no}</td>
          <td>${String(x.order_id).slice(0, 8)}…</td>
          <td>${x.status}</td>
          <td>LKR ${money(x.total_amount)}</td>
          <td>${dt(x.issued_at)}</td>
          <td>${dt(x.paid_at)}</td>
          <td><button class="btn-mini" data-inv="${x.invoice_no}">View</button></td>
        </tr>
      `).join("");

            setInvMsg("");
        } catch (e) {
            setInvMsg(e.message || "Failed to load invoices", true);
        }
    }

    invBody.addEventListener("click", async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const invoiceNo = b.dataset.inv;
        if (!invoiceNo) return;

        try {
            detailHint.textContent = `Loading ${invoiceNo}...`;
            const res = await apiFetch(`/billing/invoices/${encodeURIComponent(invoiceNo)}`);
            const inv = res.data.invoice;
            const pays = res.data.payments || [];

            invDetail.textContent = JSON.stringify(inv, null, 2);
            detailPays.innerHTML = pays.map(p => `
        <tr>
          <td>${p.method}</td>
          <td>${p.status}</td>
          <td>${money(p.amount)}</td>
          <td>${p.transaction_ref || "-"}</td>
          <td>${dt(p.initiated_at)}</td>
          <td>${dt(p.completed_at)}</td>
        </tr>
      `).join("");

            detailHint.textContent = `Invoice: ${invoiceNo}`;
        } catch (err) {
            detailHint.textContent = "Select an invoice";
            invDetail.textContent = "";
            detailPays.innerHTML = "";
            setInvMsg(err.message || "Failed to load invoice detail", true);
        }
    });

    async function loadPayments() {
        try {
            const qs = new URLSearchParams();
            if (payStatus.value) qs.set("status", payStatus.value);
            if (payMethod.value) qs.set("method", payMethod.value);
            if (payFrom.value.trim()) qs.set("from", payFrom.value.trim());
            qs.set("limit", "50");

            setPayMsg("Loading payments...");
            const res = await apiFetch(`/billing/payments?${qs.toString()}`);
            payments = res.data || [];

            payBody.innerHTML = payments.map(p => `
        <tr>
          <td>${p.invoice_no}</td>
          <td>${p.method}</td>
          <td>${p.status}</td>
          <td>${money(p.amount)}</td>
          <td>${p.transaction_ref || "-"}</td>
          <td>${dt(p.initiated_at)}</td>
          <td>${dt(p.completed_at)}</td>
        </tr>
      `).join("");

            setPayMsg("");
        } catch (e) {
            setPayMsg(e.message || "Failed to load payments", true);
        }
    }

    // filters auto-load
    [invStatus].forEach(el => el.addEventListener("change", loadInvoices));
    [payStatus, payMethod].forEach(el => el.addEventListener("change", loadPayments));

    expInv.addEventListener("click", () => {
        const rows = [
            ["invoice_no", "order_id", "status", "total_amount", "issued_at", "paid_at"],
            ...invoices.map(i => [i.invoice_no, i.order_id, i.status, i.total_amount, i.issued_at, i.paid_at])
        ];
        downloadCSV("invoices.csv", rows);
    });

    expPay.addEventListener("click", () => {
        const rows = [
            ["invoice_no", "method", "status", "amount", "transaction_ref", "initiated_at", "completed_at", "failure_reason"],
            ...payments.map(p => [p.invoice_no, p.method, p.status, p.amount, p.transaction_ref, p.initiated_at, p.completed_at, p.failure_reason])
        ];
        downloadCSV("payments.csv", rows);
    });

    (async function boot() {
        const ok = await guardAdminOrHo();
        if (!ok) return;
        showTab("inv");
        await loadSummary();
        await loadInvoices();
        setMsg("");
    })();
})();
