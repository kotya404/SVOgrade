let currentPos = null;
let targetPos = null;
let wheelRotation = 0;

const wheel = document.getElementById('wheel');
const currentPosDisplay = document.getElementById('current-pos-display');
const targetPosDisplay = document.getElementById('target-pos-display');
const chanceValue = document.getElementById('chance-value');
const upgradeBtn = document.getElementById('upgrade-btn');
const historyList = document.getElementById('history-list');
const overlay = document.getElementById('overlay');
const resultTitle = document.getElementById('result-title');
const resultItem = document.getElementById('result-item');
const closeOverlay = document.getElementById('close-overlay');

async function init() {
    try {
        const response = await fetch('data.json');
        const data = await response.json();
        window.data = data;

        const savedPosId = localStorage.getItem('svograde_current_pos');
        const posId = savedPosId ? parseInt(savedPosId) : 1;
        currentPos = window.data.positions.find(p => p.id === posId) || window.data.positions[0];
        
        const currentIdx = window.data.positions.findIndex(p => p.id === currentPos.id);
        targetPos = window.data.positions[currentIdx + 1] || window.data.positions[0];

        renderPositions();
        updateChance();
        renderHistory();

        upgradeBtn.addEventListener('click', handleUpgrade);
        closeOverlay.addEventListener('click', () => {
            overlay.classList.add('hidden');
        });

    } catch (e) {
        console.error("Error initializing app:", e);
    }
}

function renderPositions() {
    currentPosDisplay.innerHTML = `
        <span class="pos-name">${currentPos.name}</span>
        <span class="pos-price">${currentPos.price}</span>
    `;
    
    targetPosDisplay.innerHTML = `
        <span class="pos-name">${targetPos.name}</span>
        <span class="pos-price">${targetPos.price}</span>
    `;

    const totalPositions = window.data.positions.length;
    const anglePerSegment = 360 / totalPositions;
    
    let gradientParts = [];
    window.data.positions.forEach((pos, i) => {
        const startAngle = i * anglePerSegment;
        const endAngle = (i + 1) * anglePerSegment;
        gradientParts.push(`${pos.color} ${startAngle}deg ${endAngle}deg`);
    });

    wheel.style.background = `conic-gradient(${gradientParts.join(', ')})`;
    wheel.innerHTML = '';
}

function updateChance() {
    if (!currentPos || !targetPos) return;
    const chance = (currentPos.price / targetPos.price) * 100;
    chanceValue.innerText = chance.toFixed(2);
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('svograde_history')) || [];
    historyList.innerHTML = '';
    history.slice(-10).reverse().forEach(entry => {
        const div = document.createElement('div');
        div.className = `history-item ${entry.success ? 'success' : 'fail'}`;
        div.innerHTML = `
            <span>${entry.from} &rarr; ${entry.to}</span>
            <span>${entry.success ? 'УСПЕХ' : 'ПРОВАЛ'}</span>
        `;
        historyList.appendChild(div);
    });
}

async function handleUpgrade() {
    if (currentPos.id === targetPos.id) {
        alert("Целевая должность должна быть выше текущей!");
        return;
    }

    upgradeBtn.disabled = true;
    
    const chance = (currentPos.price / targetPos.price) * 100;
    const success = Math.random() * 100 <= chance;

    const extraDegrees = 360 * 5;
    const targetDegree = (targetPos.id - 1) * (360 / window.data.positions.length);
    const finalRotation = extraDegrees + (360 - targetDegree);
    
    wheelRotation += finalRotation;
    wheel.style.transform = `rotate(${wheelRotation}deg)`;

    setTimeout(() => {
        const oldName = currentPos.name;
        const targetName = targetPos.name;

        if (success) {
            currentPos = targetPos;
            localStorage.setItem('svograde_current_pos', currentPos.id);
            
            resultTitle.innerText = "УСПЕХ!";
            resultItem.innerHTML = `<p>Вы получили должность: ${currentPos.name}</p>`;
            
            const currentIdx = window.data.positions.findIndex(p => p.id === currentPos.id);
            targetPos = window.data.positions[currentIdx + 1] || window.data.positions[0];
        } else {
            resultTitle.innerText = "НЕ ПОВЕЗЛО";
            resultItem.innerHTML = `<p>Вы остались на должности: ${currentPos.name}</p>`;
        }

        const history = JSON.parse(localStorage.getItem('svograde_history')) || [];
        history.push({
            from: oldName,
            to: success ? targetName : oldName,
            success: success,
            timestamp: Date.now()
        });
        localStorage.setItem('svograde_history', JSON.stringify(history));

        renderPositions();
        updateChance();
        renderHistory();
        renderHistory();

        overlay.classList.remove('hidden');
        upgradeBtn.disabled = false;
    }, 4000);
}

init();
