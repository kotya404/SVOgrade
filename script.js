const ranks = [
    { name: 'Штурмовик', price: 1, icon: '🎖️' },
    { name: 'Ефрейтор', price: 2, icon: '🎖️' },
    { name: 'Сержант', price: 4, icon: '🎖️' },
    { name: 'Лейтенант', price: 8, icon: '🎖️' },
    { name: 'Капитан', price: 16, icon: '🎖️' },
    { name: 'Майор', price: 32, icon: '🎖️' },
    { name: 'Полковник', price: 64, icon: '🎖️' },
    { name: 'Генерал', price: 128, icon: '🎖️' },
    { name: 'Легенда', price: 256, icon: '🏆' }
];

// Сброс старых данных, если в инвентаре больше 1 звания
let ownedRanks = JSON.parse(localStorage.getItem('sv_owned') || '[0]');
if (ownedRanks.length > 1) {
    ownedRanks = [0];
    localStorage.setItem('sv_owned', JSON.stringify(ownedRanks));
}

let balance = Math.max(0, parseInt(localStorage.getItem('sv_balance') || '5'));
let currentRank = Math.min(...ownedRanks);
let targetIndex = null;
let history = JSON.parse(localStorage.getItem('sv_history') || '[]');

function save() {
    balance = Math.max(0, balance);
    localStorage.setItem('sv_balance', balance);
    localStorage.setItem('sv_owned', JSON.stringify(ownedRanks));
    localStorage.setItem('sv_history', JSON.stringify(history));
    document.getElementById('balance').textContent = balance;
}

function renderInventory() {
    const box = document.getElementById('inventoryList');
    box.innerHTML = '';
    ownedRanks.forEach(i => {
        const div = document.createElement('div');
        div.className = 'rank-card' + (i === currentRank ? ' selected' : '');
        div.innerHTML = `<span>${ranks[i].icon} ${ranks[i].name}</span><span style="color:#ffd700">${ranks[i].price} к.</span>`;
        div.onclick = () => { currentRank = i; renderInventory(); updateChance(); renderTargets(); };
        box.appendChild(div);
    });
    if (ownedRanks.length === 0) box.innerHTML = '<p>Пусто</p>';
}

function renderShop() {
    const box = document.getElementById('shopList');
    box.innerHTML = '';
    ranks.forEach((r, i) => {
        const owned = ownedRanks.includes(i);
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `<span>${r.icon} ${r.name}</span>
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

function renderTargets() {
    const list = document.getElementById('targetList');
    list.innerHTML = '';
    ranks.forEach((r, i) => {
        if (ownedRanks.includes(i) || i <= currentRank) return;
        const div = document.createElement('div');
        div.className = 'rank-card' + (i === targetIndex ? ' selected' : '');
        div.innerHTML = `<span>${r.icon} ${r.name}</span><span style="color:#ffd700">${r.price} к.</span>`;
        div.onclick = () => { targetIndex = i; renderTargets(); updateChance(); };
        list.appendChild(div);
    });
    if (list.children.length === 0) list.innerHTML = '<p>Нет целей</p>';
}

function updateChance() {
    const circle = document.getElementById('chanceCircle');
    const chanceText = document.getElementById('chanceText');
    const icon = document.getElementById('chanceIcon');

    if (targetIndex === null || targetIndex <= currentRank) {
        chanceText.textContent = '0.00%';
        circle.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        icon.textContent = ranks[currentRank].icon;
        return;
    }

    const chance = Math.min((ranks[currentRank].price / ranks[targetIndex].price) * 100, 100);
    chanceText.textContent = chance.toFixed(2) + '%';
    icon.textContent = ranks[currentRank].icon;

    const deg = (chance / 100) * 360;
    circle.style.background = `conic-gradient(#ff4500 0deg ${deg}deg, #1e1e1e ${deg}deg 360deg)`;
}

function showNotif(title, sub, type) {
    const box = document.getElementById('notifBox');
    const notif = document.createElement('div');
    notif.className = 'notif ' + type;
    notif.innerHTML = `
        <div class="notif-title">${title}</div>
        <div class="notif-sub">${sub}</div>
        <span class="notif-close">&times;</span>
    `;
    notif.querySelector('.notif-close').onclick = () => notif.remove();
    box.appendChild(notif);
    requestAnimationFrame(() => notif.classList.add('show'));
    setTimeout(() => {
        notif.classList.remove('show');
        setTimeout(() => notif.remove(), 400);
    }, 3000);
}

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

function upgrade() {
    if (targetIndex === null || targetIndex <= currentRank) {
        showNotif('Ошибка', 'Выбери цель апгрейда', 'lose');
        return;
    }
    const price = ranks[targetIndex].price;
    if (balance < price) {
        showNotif('Недостаточно', 'Мало контрактов', 'lose');
        return;
    }

    const chance = (ranks[currentRank].price / price) * 100;
    const circle = document.getElementById('chanceCircle');

    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        if (success) {
            balance -= price;
            if (!ownedRanks.includes(targetIndex)) ownedRanks.push(targetIndex);
            currentRank = targetIndex;
            history.unshift({ from: ranks[currentRank].name, to: ranks[targetIndex].name, result: 'Успех', time: new Date().toLocaleString() });
            showNotif('100', 'Победа', 'win');
            flash('win');
            circle.classList.add('win');
            setTimeout(() => circle.classList.remove('win'), 500);
        } else {
            balance -= ranks[currentRank].price;
            history.unshift({ from: ranks[currentRank].name, to: ranks[targetIndex].name, result: 'Провал', time: new Date().toLocaleString() });
            showNotif('200', 'Проигрыш', 'lose');
            flash('lose');
            circle.classList.add('lose');
            setTimeout(() => circle.classList.remove('lose'), 500);
        }
        targetIndex = null;
        save();
        updateAll();
        renderHistory();
    }, 500);
}

function updateAll() {
    renderInventory();
    renderShop();
    renderTargets();
    updateChance();
    document.getElementById('balance').textContent = balance;
}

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

window.addEventListener('storage', (e) => {
    if (e.key === 'sv_balance') {
        balance = Math.max(0, parseInt(e.newValue || '0'));
        document.getElementById('balance').textContent = balance;
        renderShop();
    }
});

updateAll();
renderHistory();