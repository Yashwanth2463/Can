const CAN_PRICE = 30;

// Users and roles
const users = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "driver1", password: "driver123", role: "driver", driverId: 1 },
  { username: "driver2", password: "driver123", role: "driver", driverId: 2 },
  { username: "driver3", password: "driver123", role: "driver", driverId: 3 },
  { username: "driver4", password: "driver123", role: "driver", driverId: 4 }
];

// Driver data
let drivers = [
  { id: 1, name: "Driver 1", phone: "", assignedCustomers: 0, deliveredCans: 0, returnedCans: 0, pendingPayments: 0 },
  { id: 2, name: "Driver 2", phone: "", assignedCustomers: 0, deliveredCans: 0, returnedCans: 0, pendingPayments: 0 },
  { id: 3, name: "Driver 3", phone: "", assignedCustomers: 0, deliveredCans: 0, returnedCans: 0, pendingPayments: 0 },
  { id: 4, name: "Driver 4", phone: "", assignedCustomers: 0, deliveredCans: 0, returnedCans: 0, pendingPayments: 0 }
];

// Load customers from localStorage
let customers = JSON.parse(localStorage.getItem("customers")) || [];

// Sections
const adminSections = document.querySelectorAll(".admin-section");
const driverSections = document.querySelectorAll(".driver-section");
const mainContent = document.getElementById("main-content");
mainContent.style.display = "none";

// ----- LOGIN -----
document.getElementById("loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  const role = document.getElementById("role").value;
  const user = users.find(u => u.username === username && u.password === password && u.role === role);

  if (user) {
    document.getElementById("loginSection").style.display = "none";
    mainContent.style.display = "block";

    if (role === "admin") {
      adminSections.forEach(s => s.style.display = "block");
      updateAdminDashboard();
      initAdminMap();
    } else {
      driverSections.forEach(s => s.style.display = "block");
      loadDriverDashboard(user.driverId);
    }
  } else {
    document.getElementById("loginError").innerText = "Invalid credentials!";
  }
});

// ----- LOGOUT -----
document.getElementById("logoutBtn").addEventListener("click", () => {
  mainContent.style.display = "none";
  adminSections.forEach(s => s.style.display = "none");
  driverSections.forEach(s => s.style.display = "none");
  document.getElementById("loginSection").style.display = "block";
  document.getElementById("username").value = "";
  document.getElementById("password").value = "";
  document.getElementById("role").value = "admin";
  document.getElementById("loginError").innerText = "";
});

// ----- ADD CUSTOMER -----
document.getElementById("customerForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("customerName").value;
  const phone = document.getElementById("customerPhone").value;
  const address = document.getElementById("customerAddress").value;
  const note = document.getElementById("customerNote").value;
  const fullCans = Number(document.getElementById("fullCans").value);
  const emptyCans = Number(document.getElementById("emptyCans").value);
  const totalCans = fullCans + emptyCans;
  const amtPaid = fullCans * CAN_PRICE;
  const schedule = document.getElementById("deliverySchedule").value;
  const payment = document.getElementById("paymentType").value;
  const assignedDriverId = Number(document.getElementById("assignDriver").value);
  const lat = parseFloat(document.getElementById("latitude").value);
  const lng = parseFloat(document.getElementById("longitude").value);

  customers.push({ name, phone, address, note, fullCans, emptyCans, totalCans, amtPaid, schedule, payment, assignedDriverId, lat, lng });
  localStorage.setItem("customers", JSON.stringify(customers));

  updateAdminDashboard();
  updateDriverCustomerTable(assignedDriverId);
  initAdminMap();

  e.target.reset();
});

// ----- ADD DRIVER -----
document.getElementById("driverForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("driverName").value;
  const phone = document.getElementById("driverPhone").value;
  const newId = drivers.length + 1;
  drivers.push({ id: newId, name, phone, assignedCustomers: 0, deliveredCans: 0, returnedCans: 0, pendingPayments: 0 });
  updateAdminDashboard();
  e.target.reset();
});

// ----- UPDATE ADMIN DASHBOARD -----
function updateAdminDashboard() {
  // Update customer table
  const tbodyCust = document.querySelector("#customerTable tbody");
  tbodyCust.innerHTML = "";
  customers.forEach(c => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${c.phone}</td>
      <td>${c.totalCans}</td>
      <td>${c.fullCans}</td>
      <td>${c.emptyCans}</td>
      <td>${c.payment}</td>
      <td>₹${c.amtPaid}</td>
      <td>${c.schedule}</td>
    `;
    tbodyCust.appendChild(tr);
  });

  // Update driver table
  const tbodyDriver = document.querySelector("#driverTable tbody");
  tbodyDriver.innerHTML = "";
  drivers.forEach(d => {
    const assigned = customers.filter(c => c.assignedDriverId === d.id);
    d.assignedCustomers = assigned.length;
    d.deliveredCans = assigned.reduce((sum, c) => sum + c.fullCans, 0);
    d.returnedCans = assigned.reduce((sum, c) => sum + c.emptyCans, 0);
    d.pendingPayments = assigned.reduce((sum, c) => sum + c.amtPaid, 0);
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${d.name}</td><td>${d.phone}</td><td>${d.assignedCustomers}</td><td>${d.deliveredCans}</td><td>${d.returnedCans}</td><td>₹${d.pendingPayments}</td>`;
    tbodyDriver.appendChild(tr);
  });

  document.getElementById("totalCustomers").innerText = customers.length;
  document.getElementById("totalDrivers").innerText = drivers.length;
  document.getElementById("deliveredCans").innerText = customers.reduce((sum, c) => sum + c.fullCans, 0);
  const pendingSum = customers.reduce((sum, c) => sum + c.amtPaid, 0);
  document.getElementById("pendingPayments").innerText = `₹${pendingSum}`;
  document.getElementById("profit").innerText = `₹${pendingSum}`;
}

// ----- DRIVER DASHBOARD -----
function loadDriverDashboard(driverId) {
  const driver = drivers.find(d => d.id === driverId);
  document.getElementById("driverNameDisplay").innerText = `Welcome, ${driver.name}`;
  updateDriverCustomerTable(driverId);
  initDriverMap(driverId);
  startQrScanner(driverId);
}

// ----- DRIVER CUSTOMER TABLE -----
function updateDriverCustomerTable(driverId) {
  const tbody = document.querySelector("#driverCustomerTable tbody");
  tbody.innerHTML = "";
  customers.filter(c => c.assignedDriverId === driverId).forEach(c => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${c.phone}</td>
      <td>${c.totalCans}</td>
      <td>${c.fullCans}</td>
      <td>${c.emptyCans}</td>
      <td>${c.payment}</td>
      <td>₹${c.amtPaid}</td>
      <td>${c.schedule}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ----- QR SCANNER -----
function startQrScanner(driverId) {
  const qrResult = document.getElementById("qrResult");
  const html5QrCode = new Html5Qrcode("reader");
  html5QrCode.start({ facingMode: "environment" }, { fps: 10, qrbox: 250 },
    decodedText => {
      qrResult.innerText = `Delivery confirmed for: ${decodedText}`;
      const driverCustomers = customers.filter(c => c.assignedDriverId === driverId && c.name === decodedText);
      if (driverCustomers.length > 0) {
        driverCustomers[0].delivered = driverCustomers[0].fullCans;
        localStorage.setItem("customers", JSON.stringify(customers));
        updateAdminDashboard();
        updateDriverCustomerTable(driverId);
      }
    },
    errorMessage => { }
  ).catch(err => console.error(err));
}

// ----- PHOTO UPLOAD -----
document.getElementById("photoUpload").addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) {
    alert(`Photo ${file.name} selected (store to server/Firebase in future)`);
  }
});

// ----- EXPORT CSV -----
document.getElementById("exportCSVBtn").addEventListener("click", exportCSV);
function exportCSV() {
  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent += "Name,Phone,Total Cans,Full Cans,Empty Cans,Payment Type,Amount Paid,Schedule\n";
  customers.forEach(c => {
    csvContent += `${c.name},${c.phone},${c.totalCans},${c.fullCans},${c.emptyCans},${c.payment},${c.amtPaid},${c.schedule}\n`;
  });
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "customers.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ----- ADMIN MAP -----
function initAdminMap() {
  const map = new google.maps.Map(document.getElementById("adminMap"), { zoom: 12, center: { lat: 0, lng: 0 } });
  if (customers.length > 0) map.setCenter({ lat: customers[0].lat, lng: customers[0].lng });
  customers.forEach(c => {
    const driverColor = ["red", "blue", "green", "orange"][c.assignedDriverId - 1] || "gray";
    const marker = new google.maps.Marker({
      position: { lat: c.lat, lng: c.lng },
      map: map,
      title: c.name,
      icon: `http://maps.google.com/mapfiles/ms/icons/${driverColor}-dot.png`
    });
    const infoWindow = new google.maps.InfoWindow({ content: `<b>${c.name}</b><br>Total: ${c.totalCans}<br>Full: ${c.fullCans}<br>Empty: ${c.emptyCans}<br>₹${c.amtPaid}` });
    marker.addListener("click", () => infoWindow.open(map, marker));
  });
}

// ----- DRIVER MAP -----
function initDriverMap(driverId) {
  const driverCustomers = customers.filter(c => c.assignedDriverId === driverId);
  const map = new google.maps.Map(document.getElementById("driverMap"), { zoom: 12, center: { lat: 0, lng: 0 } });
  if (driverCustomers.length > 0) map.setCenter({ lat: driverCustomers[0].lat, lng: driverCustomers[0].lng });
  driverCustomers.forEach(c => {
    const marker = new google.maps.Marker({ position: { lat: c.lat, lng: c.lng }, map: map, title: c.name });
    const infoWindow = new google.maps.InfoWindow({ content: `<b>${c.name}</b><br>Total: ${c.totalCans}<br>Full: ${c.fullCans}<br>Empty: ${c.emptyCans}<br>₹${c.amtPaid}` });
    marker.addListener("click", () => infoWindow.open(map, marker));
  });
}
