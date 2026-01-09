

const TOTAL_SLOTS = 5;

let parkingData = {
    slots: [],
    vehicles: [],
    totalRevenue: 0
};

function initSlots() {
    const slots = [];
    for (let i = 1; i <= TOTAL_SLOTS; i++) {
        slots.push({ number: i, occupied: false });
    }
    return slots;
}

function loadData() {
    const data = localStorage.getItem("parkingData");
    if (data) {
        parkingData = JSON.parse(data);
    } else {
        parkingData.slots = initSlots();
        saveData();
    }
}

function saveData() {
    localStorage.setItem("parkingData", JSON.stringify(parkingData));
}

loadData();

function findAvailableSlot() {
    return parkingData.slots.find(s => !s.occupied);
}

function isVehicleParked(plateNumber) {
    return parkingData.vehicles.some(v =>
        v.plateNumber === plateNumber && !v.exitTime
    );
}

function addVehicle(plateNumber, type) {
    if (isVehicleParked(plateNumber)) {
        throw new Error("Ce véhicule est déjà stationné.");
    }

    const slot = findAvailableSlot();
    if (!slot) {
        throw new Error("Parking complet.");
    }

    const vehicle = {
        plateNumber: plateNumber.toUpperCase(),
        type,
        entryTime: new Date().toISOString(),
        exitTime: null,
        slotNumber: slot.number
    };

    slot.occupied = true;
    parkingData.vehicles.push(vehicle);
    saveData();
}

function removeVehicle(plateNumber) {
    const vehicle = parkingData.vehicles.find(v =>
        v.plateNumber === plateNumber && !v.exitTime
    );

    if (!vehicle) {
        throw new Error("Véhicule introuvable.");
    }

    vehicle.exitTime = new Date().toISOString();

    const slot = parkingData.slots.find(s => s.number === vehicle.slotNumber);
    if (slot)
        {
            slot.occupied = false;
        } 
    const cost = calculateCost(vehicle);
    parkingData.totalRevenue += cost;
    saveData();

    return { vehicle, cost };
}

function calculateCost(vehicle) {
    const entry = new Date(vehicle.entryTime);
    const exit = new Date(vehicle.exitTime); //Convertit lheure de sortie en objet Date
    const hours = Math.ceil((exit - entry) / (1000 * 60 * 60));//exit - entry → différence en millisecondes 
    //pour math.ceil() arrondit toujours au supérieur Exemple : 1h20 → 2 heures (tu paies pour 2h)
    return hours <= 1 ? 5 : 5 + (hours - 1) * 3;
}

function calculateDuration(entryTime) {
    const diff = new Date() - new Date(entryTime);
    const h = Math.floor(diff / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${h}h ${m}min`;
}

function getParkedVehicles() {
    return parkingData.vehicles.filter(v => !v.exitTime);
}

const form = document.getElementById("vehicleForm");
const messageDiv = document.getElementById("message");
const vehicleList = document.getElementById("vehicleList");
const parkingSlots = document.getElementById("parkingSlots");

form.addEventListener("submit", e => {
    e.preventDefault();

    const plate = plateNumber.value.trim();
    const type = vehicleType.value;

    try {
        addVehicle(plate, type);
        showMessage("Véhicule enregistré avec succès", "success");
        form.reset();
        render();
    } catch (err) {
        showMessage(err.message, "error");
    }
});

function handleExit(plate) {
    if (!confirm("Confirmer la sortie ?")) return;

    try {
        const result = removeVehicle(plate);
        const duration = calculateDuration(result.vehicle.entryTime);
        showMessage(
            `Durée: ${duration} | Montant: ${result.cost} MAD`,
            "success"
        );
        render();
    } catch (err) {
        showMessage(err.message, "error");
    }
}

function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = "block";
    setTimeout(() => messageDiv.style.display = "none", 4000);
}


function renderStats() {
    totalSlots.textContent = TOTAL_SLOTS;
    availableSlots.textContent = parkingData.slots.filter(s => !s.occupied).length;
    occupiedSlots.textContent = parkingData.slots.filter(s => s.occupied).length;
    totalRevenue.textContent = parkingData.totalRevenue + " MAD";
}

function renderVehicleList() {
    const vehicles = getParkedVehicles();

    if (vehicles.length === 0) {
        vehicleList.innerHTML = "<p style='text-align:center;color:#999'>Aucun véhicule pour le moment</p>";
        return;
    }

    vehicleList.innerHTML = vehicles.map(v => `
        <div class="vehicle-item">
            <div class="vehicle-info">
                <strong>${v.plateNumber}</strong>
                <p>Type: ${v.type}</p>
                <p>Place: ${v.slotNumber}</p>
                <p>Durée: ${calculateDuration(v.entryTime)}</p>
            </div>
            <button class="exit-btn" onclick="handleExit('${v.plateNumber}')">
                Sortie
            </button>
        </div>
    `).join("");
}

function renderSlots() {
    parkingSlots.innerHTML = parkingData.slots.map(slot => {
        const vehicle = parkingData.vehicles.find(v =>
            v.slotNumber === slot.number && !v.exitTime
        );

        return `
            <div class="slot ${slot.occupied ? "occupied" : "available"}">
                <div class="slot-number">${slot.number}</div>
                <div class="slot-status">
                    ${slot.occupied ? vehicle.plateNumber : "Libre"}
                </div>
            </div>
        `;
    }).join("");
}

function render() {
    renderStats();
    renderVehicleList();
    renderSlots();
}

render();

/* Mise à jour automatique */
setInterval(renderVehicleList, 60000);
