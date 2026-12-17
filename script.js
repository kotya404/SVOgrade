async function startApp() {
    try {
        const response = await fetch('data.json');
        window.data = await response.json();
        
        renderItems();
        updateRank();
        renderHistory();
        
        chanceSlider.addEventListener('input', updateChanceInfo);
        upgradeBtn.addEventListener('click', handleUpgrade);
        closeOverlay.addEventListener('click', () => {
            overlay.classList.add('hidden');
        });
    } catch (e) {
        console.error("Failed to load data.json", e);
    }
}

let selectedBet = null;
let selectedTarget = null;
let expPoints = parseInt(localStorage.getItem('svograde_exp')) || 0;

const betItemsContainer = document.getElementById('bet-items');
const targetItemsContainer = document.getElementById('target-items');
const chanceSlider = document.getElementById('chance-slider');
const chanceValue = document.getElementById('chance-value');
const multiplierValue = document.getElementById('multiplier-value');
const finalChanceValue = document.getElementById('final-chance-value');
const upgradeBtn = document.getElementById('upgrade-btn');
const rankName = document.getElementById('current-rank-name');
const rankProgressBar = document.getElementById('rank-progress-bar');
const expPointsDisplay = document.getElementById('exp-points');
const historyList = document.getElementById('history-list');
const overlay = document.getElementById('overlay');
const resultTitle = document.getElementById('result-title');
const resultItem = document.getElementById('result-item');
const closeOverlay = document.getElementById('close-overlay');

function renderItems() {
    betItemsContainer.innerHTML = '';
    targetItemsContainer.innerHTML = '';

    window.data.items.forEach(item => {
        const betCard = document.createElement('div');
        betCard.className = 'item-card';
        betCard.innerHTML = `
            <img src="${item.image}" alt="${item.name}">
            <p>${item.name}</p>
            <p class="price">${item.price}</p>
        `;
        betCard.onclick = () => {
            document.querySelectorAll('#bet-items .item-card').forEach(c => c.classList.remove('selected'));
            betCard.classList.add('selected');
            selectedBet = item;
            updateChanceInfo();
        };
        betItemsContainer.appendChild(betCard);

        const targetCard = document.createElement('div');
        targetCard.className = 'item-card';
        targetCard.innerHTML = `
            <img src="${item.image}" alt="${item.name}">
            <p>${item.name}</p>
            <p class="price">${item.price}</p>
        `;
        targetCard.onclick = () => {
            document.querySelectorAll('#target-items .item-card').forEach(c => c.classList.remove('selected'));
            targetCard.classList.add('selected');
            selectedTarget = item;
            updateChanceInfo();
        };
        targetItemsContainer.appendChild(targetCard);
    });
}

function updateChanceInfo() {
    if (!selectedBet || !selectedTarget) {
        multiplierValue.innerText = '0';
        finalChanceValue.innerText = '0';
        return;
    }

    const baseChance = parseInt(chanceSlider.value);
    chanceValue.innerText = baseChance;

    const multiplier = (selectedBet.price / selectedTarget.price).toFixed(2);
    multiplierValue.innerText = multiplier;

    // Chance = (Bet / Target) * 100 * (Slider / 100)
    // But the prompt says: шанс = ставка / цена_цели * 100
    // And the slider is from 10% to 80%. 
    // Let's interpret "ползунок шанса" as a modifier or the base chance.
    // "шанс = ставка / цена_цели * 100" is the base.
    // Let's make it: final_chance = (selectedBet.price / selectedTarget.price) * 100 * (slider / 100)
    // Actually, let's follow the prompt's formula and use the slider as a multiplier or a cap.
    // "Считает множитель и итоговый шанс (шанс = ставка / цена_цели * 100)"
    // Let's assume the slider is the "multiplier" for the base chance.
    
    const base = (selectedBet.price / selectedTarget.price) * 100;
    const final = (base * (baseChance / 100)).toFixed(2);
    finalChanceValue.innerText = final;
}

function updateRank() {
    const rank = window.data.ranks.find(r => expPoints >= r.min_points) || window.data.ranks[0];
    rankName.innerText = rank.name;
    expPointsDisplay.innerText = expPoints;

    const nextRank = window.data.ranks.find(r => r.min_points > rank.min_points);
    if (nextRank) {
        const progress = ((expPoints - rank.min_points) / (nextRank.min_points - rank.min_points)) * 100;
        rankProgressBar.style.width = `${Math.min(100, progress)}%`;
    } else {
        rankProgressBar.style.width = `100%`;
    }
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('svograde_history')) || [];
    historyList.innerHTML = '';
    history.reverse().forEach(entry => {
        const div = document.createElement('div');
        div.className = `history-item ${entry.success ? 'success' : 'fail'}`;
        div.innerHTML = `
            <span>${entry.betName} &rarr; ${entry.targetName}</span>
            <span>${entry.success ? 'УСПЕХ' : 'ПРОВАЛ'}</span>
        `;
        historyList.appendChild(div);
    });
}

async function handleUpgrade() {
    if (!selectedBet || !selectedTarget) {
        alert("Выберите и ставку, и цель!");
        return;
    }

    const base = (selectedBet.price / selectedTarget.price) * 100;
    const sliderVal = parseInt(chanceSlider.value) / 100;
    const finalChance = base * sliderVal;

    // Animation
    upgradeBtn.disabled = true;
    upgradeBtn.innerText = "УПГРЕЙД...";
    
    // Simulate "roulette" animation
    let count = 0;
    const interval = setInterval(() => {
        resultTitle.innerText = "УПГРЕЙД...";
        resultItem.innerHTML = `<img src="${window.data.items[Math.floor(Math.random() * window.data.items.length)].image}">`;
        count++;
        if (count > 10) {
            clearInterval(interval);
            finalizeUpgrade(finalChance);
        }
    }, 100);
}

function finalizeUpgrade(chance) {
    const roll = Math.random() * 100;
    const success = roll <= chance;

    if (success) {
        resultTitle.innerText = "УСПЕХ!";
        resultItem.innerHTML = `
            <img src="${selectedTarget.image}">
            <p>Вы получили ${selectedTarget.name}!</p>
        `;
        expPoints += 50;
        localStorage.setItem('svograde_exp', expPoints);
    } else {
        resultTitle.innerText = "НЕ ПОВЕЗЛО";
        resultItem.innerHTML = `<p>Вы потеряли свой предмет.</p>`;
    }

    const history = JSON.parse(localStorage.getItem('svograde_history')) || [];
    history.push({
        betName: selectedBet.name,
        targetName: selectedTarget.name,
        success: success,
        timestamp: Date.now()
    });
    localStorage.setItem('svograde_history', JSON.stringify(history));

    updateRank();
    renderHistory();

    overlay.classList.remove('hidden');
    upgradeBtn.disabled = false;
    upgradeBtn.innerText = "АПГРЕЙД";
}

startApp();
