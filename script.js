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
    { name: 'Патруль', reward: 1, time: '5 мин' },
    { name: 'Захват базы', reward: 2, time: '15 мин' },
    { name: 'Спецоперация', reward: 5, time: '1 час' }
];

let balance = 5;
let currentRank = 0;
let history = [];

function loadState() {
    const savedBalance = localStorage.getItem('svograde_balance');
    if (savedBalance) balance = parseInt(savedBalance);
    const savedRank = localStorage.getItem('svograde_rank');
    if (savedRank) currentRank = parseInt(savedRank);
    const savedHistory = localStorage.getItem('svograde_history');
    if (savedHistory) history = JSON.parse(savedHistory);
}

function saveState() {
    localStorage.setItem('svograde_balance', balance);
    localStorage.setItem('svograde_rank', currentRank);
    localStorage.setItem('svograde_history', JSON.stringify(history));
}

function updateUI() {
    document.getElementById('balance').textContent = balance;
    updateSelects();
    updateChance();
}

function updateSelects() {
    const currentSelect = document.getElementById('currentRank');
    const targetSelect = document.getElementById('targetRank');
    currentSelect.innerHTML = '';
    targetSelect.innerHTML = '';

    ranks.forEach((rank, index) => {
        const option1 = document.createElement('option');
        option1.value = index;
        option1.textContent = rank.name;
        if (index === currentRank) option1.selected = true;
        currentSelect.appendChild(option1);

        const option2 = document.createElement('option');
        option2.value = index;
        option2.textContent = rank.name;
        if (index === currentRank + 1) option2.selected = true;
        targetSelect.appendChild(option2);
    });

    currentSelect.onchange = () => {
        currentRank = parseInt(currentSelect.value);
        saveState();
        updateChance();
    };
    targetSelect.onchange = updateChance;
}

function updateChance() {
    const targetIndex = parseInt(document.getElementById('targetRank').value);
    const chanceEl = document.getElementById('chanceText');
    const wheel = document.getElementById('wheel');

    if (targetIndex <= currentRank) {
        chanceEl.textContent = '0%';
        wheel.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        return;
    }

    const currentPrice = ranks[currentRank].price;
    const targetPrice = ranks[targetIndex].price;
    const chance = Math.min(Math.round((currentPrice / targetPrice) * 100), 100);

    chanceEl.textContent = chance + '%';

    const degrees = (chance / 100) * 360;
    wheel.style.background = `conic-gradient(#ff4500 0deg ${degrees}deg, #1e1e1e ${degrees}deg 360deg)`;
}

function upgrade() {
    const targetIndex = parseInt(document.getElementById('targetRank').value);

    if (targetIndex <= currentRank) {
        alert('Целевое воинское звание должно быть выше текущего!');
        return;
    }

    const currentPrice = ranks[currentRank].price;
    const targetPrice = ranks[targetIndex].price;
    const chance = Math.round((currentPrice / targetPrice) * 100);

    if (balance < targetPrice) {
        alert('Недостаточно контрактов для апгрейда!');
        return;
    }

    const arrow = document.getElementById('arrow');
    const spin = Math.floor(Math.random() * 360) + 720;
    arrow.style.transform = `translateX(-50%) rotate(${spin}deg)`;

    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        const fromName = ranks[currentRank].name;

        if (success) {
            currentRank = targetIndex;
            balance -= targetPrice;
            history.unshift({ from: fromName, to: ranks[targetIndex].name, result: 'Успех', time: new Date().toLocaleString() });
        } else {
            balance -= currentPrice;
            history.unshift({ from: fromName, to: ranks[targetIndex].name, result: 'Провал', time: new Date().toLocaleString() });
        }

        saveState();
        updateUI();
        updateHistoryList();
    }, 2000);
}

function openHistory() {
    document.getElementById('historyModal').style.display = 'block';
    updateHistoryList();
}
function closeHistory() { document.getElementById('historyModal').style.display = 'none'; }

function updateHistoryList() {
    const list = document.getElementById('historyList');
    list.innerHTML = '';
    history.forEach(item => {
        const p = document.createElement('p');
        p.innerHTML = `${item.from} → ${item.to} — <span class="${item.result === 'Успех' ? 'success' : 'fail'}">${item.result}</span> (${item.time})`;
        list.appendChild(p);
    });
}

function renderContracts() {
    const container = document.getElementById('contractsList');
    container.innerHTML = '';
    contracts.forEach((contract, index) => {
        const div = document.createElement('div');
        div.className = 'contract';
        div.innerHTML = `
            <div><strong>${contract.name}</strong><br><small>${contract.time}</small></div>
            <div>+${contract.reward} контрактов <button onclick="signContract(${index})">Подписать</button></div>
        `;
        container.appendChild(div);
    });
}

function signContract(index) {
    balance += contracts[index].reward;
    saveState();
    updateUI();
}

function resetToMain() {
    currentRank = 0;
    saveState();
    updateUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

loadState();
updateUI();
renderContracts();
