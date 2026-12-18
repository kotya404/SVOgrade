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

const contracts = [
    { name: 'Патруль', reward: 1 },
    { name: 'Захват базы', reward: 2 },
    { name: 'Спецоперация', reward: 5 }
];

let balance = 5;
let ownedRanks = [0]; // какие звания уже есть
let targetIndex = 1;
let history = [];

// Загрузка/сохранение
function loadState() {
    const b = localStorage.getItem('sv_balance'); if (b) balance = parseInt(b);
    const o = localStorage.getItem('sv_owned'); if (o) ownedRanks = JSON.parse(o);
    const h = localStorage.getItem('sv_history'); if (h) history = JSON.parse(h);
}
function saveState() {
    localStorage.setItem('sv_balance', balance);
    localStorage.setItem('sv_owned', JSON.stringify(ownedRanks));
    localStorage.setItem('sv_history', JSON.stringify(history));
}

function updateUI() {
    document.getElementById('balance').textContent = balance;
    renderInventory();
    renderShop();
    renderTargets();
    updateChance();
    renderContracts();
}

// Инвентарь — только купленные звания
function renderInventory() {
    const box = document.getElementById('inventoryList');
    box.innerHTML = '';
    ownedRanks.forEach(i => {
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `<span>${ranks[i].name}</span><span style="color:#ffd700">${ranks[i].price} к.</span>`;
        box.appendChild(div);
    });
    if (ownedRanks.length === 0) {
        box.innerHTML = '<p>Пусто. Купи звание в магазине.</p>';
    }
}

// Магазин — все звания, которые можно купить
function renderShop() {
    const box = document.getElementById('shopList');
    box.innerHTML = '';
    ranks.forEach((rank, i) => {
        const owned = ownedRanks.includes(i);
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `
            <span>${rank.name}</span>
            <button onclick="buyRank(${i})" ${owned || balance < rank.price ? 'disabled' : ''}>
                ${owned ? 'Куплено' : 'Купить за ' + rank.price}
            </button>`;
        box.appendChild(div);
    });
    // Контракты
    const cBox = document.createElement('div');
    cBox.innerHTML = '<h3 style="color:#ff4500;margin:10px 0">Контракты</h3>';
    contracts.forEach((c, i) => {
        const d = document.createElement('div');
        d.className = 'rank-card';
        d.innerHTML = `<span>${c.name}</span><button onclick="signContract(${i})">+${c.reward}</button>`;
        cBox.appendChild(d);
    });
    box.appendChild(cBox);
}

function buyRank(i) {
    if (ownedRanks.includes(i) || balance < ranks[i].price) return;
    balance -= ranks[i].price;
    ownedRanks.push(i);
    saveState();
    updateUI();
}

function signContract(i) {
    balance += contracts[i].reward;
    saveState();
    updateUI();
}

// Цель апгрейда — список званий, которые выше текущего (выбранного)
function renderTargets() {
    const box = document.getElementById('targetList');
    box.innerHTML = '';
    // текущее звание — первое в ownedRanks (или 0)
    const current = ownedRanks.length ? Math.min(...ownedRanks) : 0;
    ranks.forEach((rank, i) => {
        if (i <= current) return; // только выше текущего
        const div = document.createElement('div');
        div.className = 'rank-card';
        div.innerHTML = `
            <span>${rank.name}</span>
            <button onclick="selectTarget(${i})" ${targetIndex === i ? 'style="background:#ff4500"' : ''}>
                ${targetIndex === i ? 'Выбрано' : 'Выбрать'}
            </button>`;
        box.appendChild(div);
    });
}

function selectTarget(i) {
    targetIndex = i;
    updateUI();
}

// Шанс и цвет колеса
function updateChance() {
    const chanceEl = document.getElementById('chanceText');
    const wheel = document.getElementById('wheel');

    // текущее звание — минимальное из ownedRanks
    const current = ownedRanks.length ? Math.min(...ownedRanks) : 0;
    if (targetIndex <= current) {
        chanceEl.textContent = '0%';
        wheel.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        return;
    }

    const currentPrice = ranks[current].price;
    const targetPrice = ranks[targetIndex].price;
    const chance = Math.min(Math.round((currentPrice / targetPrice) * 100), 100);

    chanceEl.textContent = chance + '%';

    const deg = (chance / 100) * 360;
    wheel.style.background = `conic-gradient(#ff4500 0deg ${deg}deg, #1e1e1e ${deg}deg 360deg)`;
}

// Кнопки 70/50/30 — подбирают цель с ближайшим шансом
function setChance(percent) {
    const current = ownedRanks.length ? Math.min(...ownedRanks) : 0;
    let best = null;
    let bestDiff = 1000;
    for (let i = current + 1; i < ranks.length; i++) {
        const ch = Math.round((ranks[current].price / ranks[i].price) * 100);
        const diff = Math.abs(ch - percent);
        if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    if (best !== null) {
        targetIndex = best;
        updateUI();
    }
}

// Апгрейд
function upgrade() {
    const current = ownedRanks.length ? Math.min(...ownedRanks) : 0;
    if (targetIndex <= current) {
        alert('Выбери цель выше текущего звания!');
        return;
    }
    const targetPrice = ranks[targetIndex].price;
    if (balance < targetPrice) {
        alert('Недостаточно контрактов!');
        return;
    }

    const chance = Math.round((ranks[current].price / targetPrice) * 100);

    const arrow = document.getElementById('arrow');
    const spin = Math.floor(Math.random() * 360) + 720;
    arrow.style.transform = `translateX(-50%) rotate(${spin}deg)`;

    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        if (success) {
            balance -= targetPrice;
            if (!ownedRanks.includes(targetIndex)) ownedRanks.push(targetIndex);
            history.unshift({
                from: ranks[current].name,
                to: ranks[targetIndex].name,
                result: 'Успех',
                time: new Date().toLocaleString()
            });
        } else {
            balance -= ranks[current].price;
            history.unshift({
                from: ranks[current].name,
                to: ranks[targetIndex].name,
                result: 'Провал',
                time: new Date().toLocaleString()
            });
        }
        saveState();
        updateUI();
        renderHistory();
    }, 2000);
}

// История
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
    history.forEach(h => {
        const p = document.createElement('p');
        p.innerHTML = `${h.from} → ${h.to} — <span style="color:${h.result==='Успех'?'#2ecc71':'#e74c3c'}">${h.result}</span> (${h.time})`;
        box.appendChild(p);
    });
}

// Контракты (заглушка)
function renderContracts() {
    // уже в магазине вставляем, но можно оставить
}

// Сброс по логотипу
function resetToMain() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Вкладки
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    if (tab === 'inventory') {
        document.querySelectorAll('.tab')[0].classList.add('active');
        document.getElementById('inventoryTab').classList.add('active');
    } else {
        document.querySelectorAll('.tab')[1].classList.add('active');
        document.getElementById('shopTab').classList.add('active');
    }
}

// Инициализация
loadState();
updateUI();
