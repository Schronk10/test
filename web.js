/* ================= CONFIG ================= */
document.addEventListener("DOMContentLoaded", () => {
    const popup = document.getElementById("popup");
    if (popup) popup.style.display = "none";
});
const SLOT_PRICING = { Morning: 0, Afternoon: 500, Evening: 1000 };
const MAX_SLOTS_PER_DAY = 3;
const ADMIN_GMAIL = "janeight36@gmail.com";

/* ================= DATA ================= */
let reservations = JSON.parse(localStorage.getItem("reservations")) || [];
let currentDate = new Date();
let selectedDate = null;

/* ================= URL PARAMS ================= */
const params = new URLSearchParams(window.location.search);
const service = params.get("service") || "";
const basePrice = Number(params.get("price")) || 0;
let finalPrice = basePrice;

/* ================= ELEMENTS ================= */
const serviceTitle = document.getElementById("serviceTitle");
const priceDisplay = document.getElementById("priceDisplay");
const paxSelect = document.getElementById("pax");
const slotSelect = document.getElementById("timeSlot");

if (serviceTitle) serviceTitle.innerText = service;
if (priceDisplay) priceDisplay.innerText = `Price: ₱${basePrice}`;

/* ================= HELPERS ================= */
function saveReservations() {
    localStorage.setItem("reservations", JSON.stringify(reservations));
}

function formatDate(y, m, d) {
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function getRemainingSlots(dateStr) {
    return MAX_SLOTS_PER_DAY - reservations.filter(r => r.date === dateStr).length;
}

/* ================= USER CALENDAR ================= */
function renderCalendar() {
    const calendar = document.getElementById("calendar");
    const label = document.getElementById("monthYear");
    if (!calendar) return;

    calendar.innerHTML = "";
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const today = new Date().setHours(0,0,0,0);

    label.innerText = currentDate.toLocaleString("default", {
        month: "long",
        year: "numeric"
    });

    const days = new Date(year, month + 1, 0).getDate();

    for (let i = 1; i <= days; i++) {
        const dateStr = formatDate(year, month + 1, i);
        const remaining = getRemainingSlots(dateStr);
        const dateObj = new Date(year, month, i).setHours(0,0,0,0);

        const day = document.createElement("div");
        day.className = "day";
        day.innerText = i;
        day.title = remaining <= 0 ? "Fully booked" : `${remaining} slot(s) available`;

        if (dateObj < today || remaining <= 0) {
            day.classList.add("disabled");
        } else {
            day.onclick = () => {
                document.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
                day.classList.add("selected");
                selectedDate = dateStr;
                updateTimeSlots();
            };
        }

        calendar.appendChild(day);
    }
}

function prevMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
}

renderCalendar();

/* ================= TIME SLOTS ================= */
function updateTimeSlots() {
    if (!slotSelect) return;

    [...slotSelect.options].forEach(opt => {
        if (!opt.value) return;
        opt.disabled = reservations.some(r =>
            r.date === selectedDate && r.time === opt.value
        );
    });
}

/* ================= PRICE (PAX + SLOT) ================= */
paxSelect?.addEventListener("change", updateFinalPrice);
slotSelect?.addEventListener("change", updateFinalPrice);

function updateFinalPrice() {
    const pax = Number(paxSelect?.value);
    const slot = slotSelect?.value;
    if (!pax || !slot) return;

    const slotExtra = SLOT_PRICING[slot] || 0;
    finalPrice = (pax / 10) * basePrice + slotExtra;
    priceDisplay.innerText = `Price: ₱${finalPrice}`;
}

/* ================= BOOKING ================= */
function bookReservation() {
    const time = slotSelect.value;
    const pax = paxSelect.value;
    const name = document.getElementById("name").value.trim();
    const contact = document.getElementById("contact").value.trim();
    const result = document.getElementById("result");

    if (!selectedDate || !time || !pax || !name || !contact) {
        result.innerText = "Please complete all fields.";
        result.style.color = "red";
        return;
    }

    const reservation = {
        service,
        basePrice,
        pax,
        price: finalPrice,
        date: selectedDate,
        time,
        name,
        contact,
        paid: false,
        createdAt: new Date().toLocaleString(),
        image: "sample.jpg"
    };

    reservations.push(reservation);
    saveReservations();
    sendEmailConfirmation(reservation);

   document.getElementById("popup").style.display = "flex";
document.getElementById("result").innerText = "";
renderCalendar();
}

/* ================= EMAIL ================= */
function sendEmailConfirmation(r) {
    const subject = encodeURIComponent("Popup Mementos Reservation Confirmation");
    const body = encodeURIComponent(
`Hello ${r.name},

Service: ${r.service}
Pax: ${r.pax}
Price: ₱${r.price}
Date: ${r.date}
Time Slot: ${r.time}
Booked At: ${r.createdAt}`
    );

    window.open(
        `https://mail.google.com/mail/?view=cm&fs=1&to=${r.contact}&cc=${ADMIN_GMAIL}&su=${subject}&body=${body}`,
        "_blank"
    );
}

/* ================= ADMIN ================= */
function checkAdmin() {
    const pass = document.getElementById("adminPassword").value;
    const err = document.getElementById("loginError");

    if (pass === "123456") {
        document.querySelector(".admin-login").style.display = "none";
        document.querySelector(".admin").style.display = "block";
        loadReservations();
        renderAdminCalendar();
    } else {
        err.innerText = "Wrong password";
    }
}

function loadReservations() {
    const list = document.getElementById("reservationList");
    if (!list) return;

    list.innerHTML = "";

    if (!reservations.length) {
        list.innerHTML = "<p>No reservations yet.</p>";
        return;
    }

    reservations.forEach((r, i) => {
        const div = document.createElement("div");
        div.className = "reservation-card";
        div.innerHTML = `
            <strong>${r.service}</strong>

        <span class="payment-status ${r.paid ? "paid" : "unpaid"}">
            ${r.paid ? "✔ PAID" : "⏳ UNPAID"}
        </span>


            <div class="reservation-meta">
                👥 Pax: ${r.pax}<br>
                ₱${r.price}<br>
                📅 ${r.date}<br>
                ⏰ ${r.time}<br>
                🕒 ${r.createdAt}<br>
                👤 ${r.name}
            </div>

            <div class="admin-actions">
                <button onclick="togglePaid(${i})">Toggle Paid</button>
                <button class="delete" onclick="deleteReservation(${i})">Delete</button>
            </div>
        `;
        list.appendChild(div);
    });

    updateAnalytics();
}

function togglePaid(i) {
    reservations[i].paid = !reservations[i].paid;
    saveReservations();
    loadReservations();
}

function deleteReservation(i) {
    reservations.splice(i, 1);
    saveReservations();
    loadReservations();
    renderAdminCalendar();
}

function updateAnalytics() {
    document.getElementById("totalReservations").innerText = reservations.length;
    document.getElementById("totalRevenue").innerText =
        "₱" + reservations.reduce((s, r) => s + r.price, 0);
}

/* ================= ADMIN CALENDAR ================= */
function renderAdminCalendar() {
    const cal = document.getElementById("adminCalendar");
    if (!cal) return;

    cal.innerHTML = "";
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const days = new Date(y, m + 1, 0).getDate();

    for (let i = 1; i <= days; i++) {
        const remaining = getRemainingSlots(formatDate(y, m + 1, i));
        const d = document.createElement("div");

        d.className = "day " +
            (remaining <= 0 ? "full" :
            remaining < MAX_SLOTS_PER_DAY ? "partial" : "available");

        d.innerText = i;
        cal.appendChild(d);
    }
}

function goToBooking(service, price) {
    const url = `reservation.html?service=${encodeURIComponent(service)}&price=${price}`;
    window.location.href = url;
}



/* ================= POPUPS ================= */
function closePopup() {
    const popup = document.getElementById("popup");
    popup.style.display = "none";

    // Reset form so popup only appears again on new reservation
    document.getElementById("timeSlot").value = "";
    document.getElementById("pax").value = "";
    document.getElementById("name").value = "";
    document.getElementById("contact").value = "";
    selectedDate = null;

    document.querySelectorAll(".day").forEach(d =>
        d.classList.remove("selected")
    );
}

function zoomImage(src) {
    document.getElementById("zoomImg").src = src;
    document.getElementById("imageZoom").style.display = "flex";
}

function closeZoom() {
    document.getElementById("imageZoom").style.display = "none";
}
