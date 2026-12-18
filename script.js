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

let balance = parseInt(localStorage.getItem('sv_balance') || '5');
let currentRank = parseInt(localStorage.getItem('sv_current') || '0');
let history = JSON.parse(localStorage.getItem('sv_history') || '[]');
let spinAngle = 0;

document.getElementById('balance').textContent = balance;

const currentSelect = document.getElementById('currentRank');
const targetSelect = document.getElementById('targetRank');

function initSelects() {
    currentSelect.innerHTML = '';
    targetSelect.innerHTML = '';
    ranks.forEach((r, i) => {
        currentSelect.add(new Option(r.name, i));
        targetSelect.add(new Option(r.name, i));
    });
    currentSelect.value = currentRank;
    targetSelect.value = Math.min(currentRank + 1, ranks.length - 1);
}

function updateChance() {
    const c = parseInt(currentSelect.value);
    const t = parseInt(targetSelect.value);
    const chanceEl = document.getElementById('chanceText');
    const wheel = document.getElementById('wheel');

    if (t <= c) {
        chanceEl.textContent = '0%';
        wheel.style.background = 'conic-gradient(#ff4500 0deg 0deg, #1e1e1e 0deg 360deg)';
        return;
    }

    const chance = Math.min(Math.round((ranks[c].price / ranks[t].price) * 100), 100);
    chanceEl.textContent = chance + '%';
    const deg = (chance / 100) * 360;
    wheel.style.background = `conic-gradient(#ff4500 0deg ${deg}deg, #1e1e1e ${deg}deg 360deg)`;
}

currentSelect.onchange = () => {
    currentRank = parseInt(currentSelect.value);
    localStorage.setItem('sv_current', currentRank);
    updateChance();
};
targetSelect.onchange = updateChance;

function upgrade() {
    const c = parseInt(currentSelect.value);
    const t = parseInt(targetSelect.value);

    if (t <= c) { alert('Целевое звание должно быть выше!'); return; }
    const price = ranks[t].price;
    if (balance < price) { alert('Недостаточно контрактов!'); return; }

    const chance = Math.round((ranks[c].price / price) * 100);
    const arrow = document.getElementById('arrow');

    spinAngle += 1440 + Math.floor(Math.random() * 360);
    arrow.style.transform = `translate(-50%, -50%) rotate(${spinAngle}deg)`;

    setTimeout(() => {
        const success = Math.random() * 100 < chance;
        if (success) {
            balance -= price;
            localStorage.setItem('sv_current', t);
            currentRank = t;
            currentSelect.value = t;
            targetSelect.value = Math.min(t + 1, ranks.length - 1);
            history.unshift({
                from: ranks[c].name,
                to: ranks[t].name,
                result: 'Успех',
                time: new Date().toLocaleString()
            });
        } else {
            balance -= ranks[c].price;
            history.unshift({
                from: ranks[c].name,
                to: ranks[t].name,
                result: 'Провал',
                time: new Date().toLocaleString()
            });
        }
        localStorage.setItem('sv_balance', balance);
        localStorage.setItem('sv_history', JSON.stringify(history));
        document.getElementById('balance').textContent = balance;
        updateChance();
        renderHistory();
    }, 2500);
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
    if (history.length === 0) {
        box.innerHTML = '<p>Пока пусто</p>';
        return;
    }
    history.forEach(h => {
        const p = document.createElement('p');
        p.innerHTML = `${h.from} → ${h.to} — <span style="color:${h.result === 'Успех' ? '#2ecc71' : '#e74c3c'}">${h.result}</span> <small>(${h.time})</small>`;
        box.appendChild(p);
    });
}

function resetToMain() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

initSelects();
updateChance();
renderHistory();
