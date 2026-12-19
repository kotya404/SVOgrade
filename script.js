const ranks = [
    { name: 'Штурмовик', price: 1 },
    { name: 'Ефрейтор', price: 2 },
    { name: 'Сержант', price: 4 },
    { name: 'Лейтенант', price: 8 },
    { name: 'Капитан', price: 16 },
    { name: 'Майор', price: 32 },
    { name: 'Полковник', price: 64 },
    { name: 'Генерал', price: 128 },
    { name: 'Легенда', price: 256 }
];

let balance = Math.max(0, parseInt(localStorage.getItem('sv_balance') || '5'));
let ownedRanks = JSON.parse(localStorage.getItem('sv_owned') || '[0]');
let currentRank = Math.min(...ownedRanks);
let history = JSON.parse(localStorage.getItem('sv_history') || '[]');

const targetSelect = document.getElementById('targetRank');

// --- Сохранение ---
function save() {
    balance = Math.max(0, balance);
    localStorage.setItem('sv_balance', balance);
    localStorage.setItem('sv_owned', JSON.stringify(ownedRanks));
    localStorage.setItem('sv_history', JSON.stringify(history));
    document.getElementById('balance').textContent = balance;
}

// --- Инвентарь ---
function renderInventory() {
    const box = document.getElementById('inventoryList');
    box.innerHTML = '';
    ownedRanks.forEach(i => {
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `<span>${ranks[i].name}</span><span style="color:#ffd700">${ranks[i].price} к.</span>`;
        box.appendChild(div);
    });
    if (ownedRanks.length === 0) box.innerHTML = '<p>Пусто</p>';
}

// --- Магазин ---
function renderShop() {
    const box = document.getElementById('shopList');
    box.innerHTML = '';
    ranks.forEach((r, i) => {
        const owned = ownedRanks.includes(i);
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `
            <span>${r.name}</span>
            <button onclick="buyRank(${i})" ${owned || balance < r.price ? 'disabled' : ''}>
                ${owned ? 'Куплено' : 'Купить ' + r.price}
            </button>`;
        box.appendChild(div);
    });
}

function buyRank(i) {
    if (ownedRanks.includes(i) || balance < ranks[i].price) return;
    balance -= ranks[i].price;
    ownedRanks.push(i);
    save();
    updateAll();
}

// --- Цель апгрейда ---
function renderTargets() {
    targetSelect.innerHTML = '';
    ranks.forEach((r, i) => {
        if (i <= currentRank) return;
        targetSelect.add(new Option(r.name, i));
    });
    if (targetSelect.options.length === 0) {
        targetSelect.add(new Option('Максимум достигнут', currentRank));
    }
}

// --- Шанс и цвет колеса ---
function updateChance() {
    const t = parseInt(targetSelect.value);
    const chanceEl = document.getElementById('chanceText');
    const wheel = document.getElementById('wheel');

    if (t <= currentRank) {
        chanceEl.textContent = '0%';
        wheel.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        return;
    }

    const chance = Math.min(Math.round((ranks[currentRank].price / ranks[t].price) * 100), 100);
    chanceEl.textContent = chance + '%';
    const deg = (chance / 100) * 360;
    wheel.style.background = `conic-gradient(#ff4500 0deg ${deg}deg, #1e1e1e ${deg}deg 360deg)`;
}

targetSelect.onchange = updateChance;

// --- Уведомление ---
function showNotif(title, sub, type) {
    const notif = document.getElementById('notif');
    document.getElementById('notifTitle').textContent = title;
    document.getElementById('notifSub').textContent = sub;
    notif.className = 'notif ' + type;
    setTimeout(() => notif.classList.add('hidden'), 2500);
}

// --- Вспышка ---
function flash(type) {
    const overlay = document.createElement('div');
    overlay.className = 'flash-overlay ' + type;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('show'));
    setTimeout(() => {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }, 400);
}

// --- Апгрейд ---
function upgrade() {
    const t = parseInt(targetSelect.value);
    if (t <= currentRank) { alert('Выбери цель выше!'); return; }
    const price = ranks[t].price;
    if (balance < price) { alert('Недостаточно контрактов!'); return; }

    const chance = Math.round((ranks[currentRank].price / price) * 100);
    const orbit = document.getElementById('arrowOrbit');
    const container = document.getElementById('wheelContainer');

    // Крутим стрелку ВОКРУГ колеса
    orbit.style.transition = 'transform 2.2s cubic-bezier(.22,1,.36,1)';
    orbit.style.transform = 'rotate(1080deg)';

    setTimeout(() => {
        orbit.style.transition = 'none';
        orbit.style.transform = 'rotate(0deg)';

        const success = Math.random() * 100 < chance;
        if (success) {
            balance -= price;
            if (!ownedRanks.includes(t)) ownedRanks.push(t);
            currentRank = t;
            history.unshift({
                from: ranks[currentRank].name,
                to: ranks[t].name,
                result: 'Успех',
                time: new Date().toLocaleString()
            });
            showNotif('100', 'Победа', 'win');
            flash('win');
            container.classList.add('win');
            setTimeout(() => container.classList.remove('win'), 500);
        } else {
            balance -= ranks[currentRank].price;
            history.unshift({
                from: ranks[currentRank].name,
                to: ranks[t].name,
                result: 'Провал',
                time: new Date().toLocaleString()
            });
            showNotif('200', 'Проигрыш', 'lose');
            flash('lose');
            container.classList.add('lose');
            setTimeout(() => container.classList.remove('lose'), 500);
        }
        save();
        updateAll();
        renderHistory();
    }, 2200);
}

// --- Обновление всего ---
function updateAll() {
    renderInventory();
    renderShop();
    renderTargets();
    updateChance();
    document.getElementById('balance').textContent = balance;
}

// --- Вкладки Инвентарь/Магазин ---
function switchPanel(tab) {
    const tabInv = document.getElementById('tabInv');
    const tabShop = document.getElementById('tabShop');
    const inv = document.getElementById('inventoryList');
    const shop = document.getElementById('shopList');

    if (tab === 'inventory') {
        tabInv.classList.add('active'); tabShop.classList.remove('active');
        inv.classList.add('active'); shop.classList.remove('active');
    } else {
        tabShop.classList.add('active'); tabInv.classList.remove('active');
        shop.classList.add('active'); inv.classList.remove('active');
    }
}

// --- История ---
function openHistory() {
    document.getElementById('historyModal').style.display = 'block';
    renderHistory();
}
function closeHistory() {
    document.getElementById('historyModal').style.display = 'none';
}
function renderHistory() {
    const box = document.getElementById('historyList');
    box.innerHTML = '';
    if (history.length === 0) { box.innerHTML = '<p>Пока пусто</p>'; return; }
    history.forEach(h => {
        const p = document.createElement('p');
        p.innerHTML = `${h.from} → ${h.to} — <span style="color:${h.result === 'Успех' ? '#2ecc71' : '#e74c3c'}">${h.result}</span> <small>(${h.time})</small>`;
        box.appendChild(p);
    });
}

function resetToMain() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Обновление баланса при возврате с контрактов ---
window.addEventListener('storage', (e) => {
    if (e.key === 'sv_balance') {
        balance = Math.max(0, parseInt(e.newValue || '0'));
        document.getElementById('balance').textContent = balance;
        renderShop();
    }
});

// --- Инициализация ---
updateAll();
renderHistory();