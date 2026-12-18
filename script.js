// Данные о должностях
const ranks = [
    { name: 'Штурмовик', price: 100, color: '#ff4500' },
    { name: 'Ефрейтор', price: 200, color: '#ff8c00' },
    { name: 'Сержант', price: 400, color: '#ffd700' },
    { name: 'Лейтенант', price: 800, color: '#2ecc71' },
    { name: 'Капитан', price: 1600, color: '#3498db' },
    { name: 'Майор', price: 3200, color: '#9b59b6' },
    { name: 'Полковник', price: 6400, color: '#e74c3c' },
    { name: 'Генерал', price: 12800, color: '#1abc9c' },
    { name: 'Легенда', price: 25600, color: '#f1c40f' }
];

// Контракты (заглушки)
const contracts = [
    { name: 'Патруль', reward: 100, time: '5 мин' },
    { name: 'Захват базы', reward: 300, time: '15 мин' },
    { name: 'Спецоперация', reward: 1000, time: '1 час' }
];

// Состояние
let balance = 1000;
let currentRank = 0;
let history = [];

// Загрузка из localStorage
function loadState() {
    const savedBalance = localStorage.getItem('svograde_balance');
    if (savedBalance) balance = parseInt(savedBalance);
    
    const savedRank = localStorage.getItem('svograde_rank');
    if (savedRank) currentRank = parseInt(savedRank);
    
    const savedHistory = localStorage.getItem('svograde_history');
    if (savedHistory) history = JSON.parse(savedHistory);
}

// Сохранение в localStorage
function saveState() {
    localStorage.setItem('svograde_balance', balance);
    localStorage.setItem('svograde_rank', currentRank);
    localStorage.setItem('svograde_history', JSON.stringify(history));
}

// Обновление интерфейса
function updateUI() {
    document.getElementById('balance').textContent = balance;
    updateSelects();
    updateChance();
}

// Заполнение select'ов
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

// Подсчет шанса
function updateChance() {
    const targetIndex = parseInt(document.getElementById('targetRank').value);
    if (targetIndex <= currentRank) {
        document.getElementById('chanceText').textContent = '0%';
        return;
    }
    const currentPrice = ranks[currentRank].price;
    const targetPrice = ranks[targetIndex].price;
    const chance = Math.min(Math.round((currentPrice / targetPrice) * 100), 100);
    document.getElementById('chanceText').textContent = chance + '%';
}

// Апгрейд
function upgrade() {
    const targetIndex = parseInt(document.getElementById('targetRank').value);
    
    if (targetIndex <= currentRank) {
        alert('Целевая должность должна быть выше текущей!');
        return;
    }
    
    const currentPrice = ranks[currentRank].price;
    const targetPrice = ranks[targetIndex].price;
    const chance = Math.round((currentPrice / targetPrice) * 100);
    
    if (balance < targetPrice) {
        alert('Недостаточно контрактов для апгрейда!');
        return;
    }
    
    // Крутим стрелку
    const arrow = document.getElementById('arrow');
    const spin = Math.floor(Math.random() * 360) + 720;
    arrow.style.transform = `translateX(-50%) rotate(${spin}deg)`;
    
    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        
        if (success) {
            currentRank = targetIndex;
            balance -= targetPrice;
            history.unshift({
                from: ranks[currentRank].name,
                to: ranks[targetIndex].name,
                result: 'Успех',
                time: new Date().toLocaleString()
            });
        } else {
            balance -= currentPrice;
            history.unshift({
                from: ranks[currentRank].name,
                to: ranks[targetIndex].name,
                result: 'Провал',
                time: new Date().toLocaleString()
            });
        }
        
        saveState();
        updateUI();
        updateHistoryList();
    }, 2000);
}

// История
function openHistory() {
    document.getElementById('historyModal').style.display = 'block';
    updateHistoryList();
}

function closeHistory() {
    document.getElementById('historyModal').style.display = 'none';
}

function updateHistoryList() {
    const list = document.getElementById('historyList');
    list.innerHTML = '';
    history.forEach(item => {
        const p = document.createElement('p');
        p.innerHTML = `${item.from} → ${item.to} — <span class="${item.result === 'Успех' ? 'success' : 'fail'}">${item.result}</span> (${item.time})`;
        list.appendChild(p);
    });
}

// Контракты
function renderContracts() {
    const container = document.getElementById('contractsList');
    container.innerHTML = '';
    contracts.forEach((contract, index) => {
        const div = document.createElement('div');
        div.className = 'contract';
        div.innerHTML = `
            <div>
                <strong>${contract.name}</strong><br>
                <small>${contract.time}</small>
            </div>
            <div>
                +${contract.reward} контрактов
                <button onclick="signContract(${index})">Подписать</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function signContract(index) {
    balance += contracts[index].reward;
    saveState();
    updateUI();
}

// Сброс при клике на логотип
function resetToMain() {
    currentRank = 0;
    saveState();
    updateUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Инициализация
loadState();
updateUI();
renderContracts();
