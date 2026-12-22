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

let balance = Math.max(0, parseInt(localStorage.getItem('sv_balance') || '5'));
let ownedRanks = JSON.parse(localStorage.getItem('sv_owned') || '[0]');
let history = JSON.parse(localStorage.getItem('sv_history') || '[]');

// выбрано до 6 ставок и до 6 целей
let stake = [];   // массив индексов званий для ставки
let targets = []; // массив индексов целей

function save() {
    balance = Math.max(0, balance);
    localStorage.setItem('sv_balance', balance);
    localStorage.setItem('sv_owned', JSON.stringify(ownedRanks));
    localStorage.setItem('sv_history', JSON.stringify(history));
    document.getElementById('balance').textContent = balance;
    document.getElementById('balanceProfile').textContent = balance;
}

function bestRank() {
    if (ownedRanks.length === 0) return '—';
    const max = Math.max(...ownedRanks);
    return ranks[max].name;
}

function renderInventory() {
    const box = document.getElementById('inventoryList');
    box.innerHTML = '';
    if (ownedRanks.length === 0) { box.innerHTML = '<p>Пусто</p>'; return; }

    ownedRanks.forEach(i => {
        const div = document.createElement('div');
        const selected = stake.includes(i);
        div.className = 'rank-card' + (selected ? ' selected' : '');
        div.innerHTML = `
            <span>${ranks[i].icon} ${ranks[i].name} (${ranks[i].price} к.)</span>
            <div class="actions">
                <button class="sell" onclick="event.stopPropagation(); sellRank(${i})">Продать</button>
            </div>`;
        div.onclick = () => toggleStake(i);
        box.appendChild(div);
    });
}

function toggleStake(i) {
    if (stake.includes(i)) {
        stake = stake.filter(x => x !== i);
    } else {
        if (stake.length >= 6) { showNotif('Лимит', 'Максимум 6 званий', 'lose'); return; }
        stake.push(i);
    }
    renderInventory();
    updateChance();
}

function sellRank(i) {
    if (!ownedRanks.includes(i)) return;
    if (ownedRanks.length === 1) { showNotif('Нельзя', 'Последнее звание нельзя продать', 'lose'); return; }
    balance += Math.floor(ranks[i].price / 2);
    ownedRanks = ownedRanks.filter(x => x !== i);
    stake = stake.filter(x => x !== i);
    targets = targets.filter(x => x !== i);
    save();
    updateAll();
    showNotif('+' + Math.floor(ranks[i].price / 2), 'Продано', 'win');
}

function renderShop() {
    const box = document.getElementById('shopList');
    box.innerHTML = '';
    ranks.forEach((r, i) => {
        const owned = ownedRanks.includes(i);
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `
            <span>${r.icon} ${r.name} (${r.price} к.)</span>
            <div class="actions">
                <button onclick="buyRank(${i})" ${owned || balance < r.price ? 'disabled' : ''}>
                    ${owned ? 'Куплено' : 'Купить'}
                </button>
            </div>`;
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
        if (ownedRanks.includes(i)) return;
        const div = document.createElement('div');
        const selected = targets.includes(i);
        div.className = 'rank-card' + (selected ? ' selected' : '');
        div.innerHTML = `<span>${r.icon} ${r.name} (${r.price} к.)</span>`;
        div.onclick = () => toggleTarget(i);
        list.appendChild(div);
    });
    if (list.children.length === 0) list.innerHTML = '<p>Нет целей</p>';
}

function toggleTarget(i) {
    if (targets.includes(i)) {
        targets = targets.filter(x => x !== i);
    } else {
        if (targets.length >= 6) { showNotif('Лимит', 'Максимум 6 целей', 'lose'); return; }
        targets.push(i);
    }
    renderTargets();
    updateChance();
}

function sumPrices(arr) {
    return arr.reduce((s, i) => s + ranks[i].price, 0);
}

function updateChance() {
    const circle = document.getElementById('chanceCircle');
    const chanceText = document.getElementById('chanceText');
    const icon = document.getElementById('chanceIcon');

    if (stake.length === 0 || targets.length === 0) {
        chanceText.textContent = '0.00%';
        circle.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        icon.textContent = '🎖️';
        return;
    }

    const stakeSum = sumPrices(stake);
    const targetSum = sumPrices(targets);
    const chance = Math.min((stakeSum / targetSum) * 100, 100);

    chanceText.textContent = chance.toFixed(2) + '%';
    icon.textContent = ranks[stake[0]].icon;

    const deg = (chance / 100) * 360;
    circle.style.background = `conic-gradient(#ff4500 0deg ${deg}deg, #1e1e1e ${deg}deg 360deg)`;
}

function setMultiplier(mult) {
    if (stake.length === 0) { showNotif('Ошибка', 'Сначала выбери ставку', 'lose'); return; }
    const stakeSum = sumPrices(stake);
    const need = stakeSum * mult;

    // очищаем цели
    targets = [];
    const available = ranks
        .map((r, i) => ({ i, price: r.price }))
        .filter(x => !ownedRanks.includes(x.i));

    // жадно набираем цели, пока сумма < need
    available.sort((a, b) => b.price - a.price);
    for (const item of available) {
        if (targets.length >= 6) break;
        if (targets.includes(item.i)) continue;
        targets.push(item.i);
        if (sumPrices(targets) >= need) break;
    }
    renderTargets();
    updateChance();
    showNotif('x' + mult, 'Цели подобраны', 'win');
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
    if (stake.length === 0 || targets.length === 0) {
        showNotif('Ошибка', 'Выбери ставку и цель', 'lose');
        return;
    }
    const stakeSum = sumPrices(stake);
    const targetSum = sumPrices(targets);
    const chance = Math.min((stakeSum / targetSum) * 100, 100);
    const circle = document.getElementById('chanceCircle');

    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        if (success) {
            // ставки списываются
            ownedRanks = ownedRanks.filter(i => !stake.includes(i));
            // цели добавляются
            targets.forEach(t => { if (!ownedRanks.includes(t)) ownedRanks.push(t); });
            balance -= targetSum;
            history.unshift({
                from: stake.map(i => ranks[i].name).join(', '),
                to: targets.map(i => ranks[i].name).join(', '),
                result: 'Успех',
                time: new Date().toLocaleString()
            });
            showNotif('100', 'Победа', 'win');
            flash('win');
            circle.classList.add('win');
            setTimeout(() => circle.classList.remove('win'), 500);
        } else {
            // ставки списываются
            ownedRanks = ownedRanks.filter(i => !stake.includes(i));
            balance -= stakeSum;
            history.unshift({
                from: stake.map(i => ranks[i].name).join(', '),
                to: targets.map(i => ranks[i].name).join(', '),
                result: 'Провал',
                time: new Date().toLocaleString()
            });
            showNotif('200', 'Проигрыш', 'lose');
            flash('lose');
            circle.classList.add('lose');
            setTimeout(() => circle.classList.remove('lose'), 500);
        }
        stake = [];
        targets = [];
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
    document.getElementById('balanceProfile').textContent = balance;
    document.getElementById('bestRank').textContent = bestRank();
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

updateAll();
renderHistory();