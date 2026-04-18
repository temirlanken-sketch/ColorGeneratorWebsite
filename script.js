const paletteContainer = document.getElementById('palette');
const searchInput = document.getElementById('searchInput');
const genBtn = document.getElementById('genBtn');
const totalGenText = document.getElementById('totalGen');
const gradBar = document.getElementById('gradBar');

let colors = [];
let lockedIndices = new Set();
let history = [];
let historyStep = -1;
let currentMode = 'random';
let totalCount = 0;

const colorMap = {
    'красный': 0, 'вишня': 345, 'розовый': 330, 'закат': 15,
    'оранжевый': 30, 'персик': 25, 'желтый': 55, 'песок': 45,
    'зеленый': 120, 'мята': 155, 'лес': 135, 'голубой': 195, 
    'небо': 210, 'море': 185, 'синий': 225, 'фиолетовый': 275, 
    'лаванда': 260, 'сакура': 350, 'бежевый': 35
};

function generate(useSearch = false) {
    let baseHue = Math.floor(Math.random() * 360);
    const query = searchInput.value.toLowerCase().trim();

    if (useSearch && query !== "") {
        let found = false;
        for (let key in colorMap) {
            if (query.includes(key)) {
                baseHue = colorMap[key];
                found = true;
                break;
            }
        }
        if (!found) {
            baseHue = query.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360;
        }
    }

    const newColors = [];
    for (let i = 0; i < 5; i++) {
        if (lockedIndices.has(i) && colors[i]) {
            newColors.push(colors[i]);
        } else {
            let h;
            if (currentMode === 'mono') h = baseHue;
            else if (currentMode === 'analogous') h = (baseHue + (i * 20)) % 360;
            else h = (baseHue + Math.random() * 360) % 360;

            let s = 55 + Math.random() * 15;
            let l = 88 + Math.random() * 5;
            newColors.push(`hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`);
        }
    }

    colors = newColors;
    totalCount++;
    totalGenText.innerText = `ПАЛИТР СОЗДАНО: ${totalCount}`;
    saveToHistory();
    render();
}

function render() {
    paletteContainer.innerHTML = '';
    colors.forEach((hsl, i) => {
        const hex = hslToHex(hsl);
        const card = document.createElement('div');
        card.className = `color-card ${lockedIndices.has(i) ? 'locked' : ''}`;
        card.style.backgroundColor = hsl;
        card.ondblclick = () => copy(hex);

        card.innerHTML = `
            <button class="lock-btn" onclick="toggleLock(${i})">
                ${lockedIndices.has(i) ? '🔒' : '🔓'}
            </button>
            <span class="color-hex" onclick="copy('${hex}')">${hex}</span>
        `;
        paletteContainer.appendChild(card);
    });

    const hexList = colors.map(c => hslToHex(c));
    gradBar.style.background = `linear-gradient(90deg, ${hexList.join(', ')})`;
    document.body.style.backgroundColor = colors[0].replace(/(\d+)%\)/, '97%)');
    updateNav();
}

function hslToHex(hsl) {
    let match = hsl.match(/\d+/g);
    let h = match[0]/360, s = match[1]/100, l = match[2]/100;
    let q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    let p = 2 * l - q;
    const f = t => {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
    };
    const c = x => Math.round(x * 255).toString(16).padStart(2, '0').toUpperCase();
    return `#${c(f(h+1/3))}${c(f(h))}${c(f(h-1/3))}`;
}

function toggleLock(i) {
    lockedIndices.has(i) ? lockedIndices.delete(i) : lockedIndices.add(i);
    render();
}

function saveToHistory() {
    if (historyStep < history.length - 1) history = history.slice(0, historyStep + 1);
    history.push({ colors: [...colors], locked: new Set(lockedIndices) });
    historyStep++;
}

function stepHistory(dir) {
    const state = history[historyStep + dir];
    if (state) {
        historyStep += dir;
        colors = [...state.colors];
        lockedIndices = new Set(state.locked);
        render();
    }
}

function updateNav() {
    document.getElementById('prevBtn').disabled = historyStep <= 0;
    document.getElementById('nextBtn').disabled = historyStep >= history.length - 1;
}

function copy(text) {
    navigator.clipboard.writeText(text);
    const toast = document.getElementById('toast');
    toast.innerText = `Скопировано: ${text}`;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 2000);
}

genBtn.onclick = () => generate(searchInput.value !== "");
document.getElementById('searchBtn').onclick = () => generate(true);
document.getElementById('prevBtn').onclick = () => stepHistory(-1);
document.getElementById('nextBtn').onclick = () => stepHistory(1);
document.getElementById('lockAllBtn').onclick = () => { [0,1,2,3,4].forEach(i => lockedIndices.add(i)); render(); };
document.getElementById('unlockAllBtn').onclick = () => { lockedIndices.clear(); render(); };
gradBar.onclick = () => copy(`background: linear-gradient(90deg, ${colors.map(c => hslToHex(c)).join(', ')});`);

document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = btn.dataset.mode;
        generate(searchInput.value !== "");
    };
});

window.onkeydown = (e) => { if(e.code === 'Space' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); generate(searchInput.value !== ""); } };

generate();