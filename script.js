// Система баланса
let balance = parseInt(localStorage.getItem('casinoBalance')) || 1000;

const symbols = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣'];
let isSpinning = false;

// Блэкджек
const suits = ['♠️', '♥️', '♣️', '♦️'];
const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
let deck = [];
let playerHand = [];
let dealerHand = [];
let currentBet = 0;
let gameActive = false;

function updateBalance(amount) {
    balance += amount;
    localStorage.setItem('casinoBalance', balance);
    document.getElementById('balance').textContent = balance;

    if (balance <= 0) {
        showMessage('💸 Баланс исчерпан! Пополните счет.', 'lose');
    }
}

function showMessage(message, type) {
    const resultEl = document.getElementById('slotResult');
    resultEl.textContent = message;
    resultEl.className = `slot-result ${type}`;
}

// === СЛОТ-МАШИНА ===

function spinSlot() {
    if (isSpinning) return;

    const bet = parseInt(document.getElementById('slotBet').value);

    if (bet > balance) {
        showMessage('❌ Недостаточно средств!', 'lose');
        return;
    }

    if (bet < 10) {
        showMessage('❌ Минимальная ставка: 10', 'lose');
        return;
    }

    isSpinning = true;
    updateBalance(-bet);

    const reels = [
        document.getElementById('reel1'),
        document.getElementById('reel2'),
        document.getElementById('reel3')
    ];

    reels.forEach(reel => reel.classList.add('spinning'));

    showMessage('🎰 Крутим...', '');

    setTimeout(() => {
        const results = [
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)]
        ];

        reels.forEach((reel, index) => {
            reel.textContent = results[index];
            reel.classList.remove('spinning');
        });

        checkSlotWin(results, bet);
        isSpinning = false;
    }, 1000);
}

function checkSlotWin(results, bet) {
    const [r1, r2, r3] = results;

    // Джекпот - три семерки
    if (r1 === '7️⃣' && r2 === '7️⃣' && r3 === '7️⃣') {
        const win = bet * 50;
        updateBalance(win);
        showMessage(`🎉 ДЖЕКПОТ! Выигрыш: ${win} 💰`, 'jackpot');
        return;
    }

    // Три одинаковых
    if (r1 === r2 && r2 === r3) {
        const win = bet * 10;
        updateBalance(win);
        showMessage(`🎊 Три одинаковых! Выигрыш: ${win} 💰`, 'win');
        return;
    }

    // Два одинаковых
    if (r1 === r2 || r2 === r3 || r1 === r3) {
        const win = bet * 2;
        updateBalance(win);
        showMessage(`✨ Два одинаковых! Выигрыш: ${win} 💰`, 'win');
        return;
    }

    showMessage(`❌ Проигрыш: -${bet} 💰`, 'lose');
}

// === БЛЭКДЖЕК ===

function createDeck() {
    deck = [];
    for (let suit of suits) {
        for (let value of values) {
            deck.push({ suit, value });
        }
    }
    return shuffle(deck);
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function getCardValue(card) {
    if (card.value === 'A') return 11;
    if (['J', 'Q', 'K'].includes(card.value)) return 10;
    return parseInt(card.value);
}

function calculateScore(hand) {
    let score = 0;
    let aces = 0;

    for (let card of hand) {
        score += getCardValue(card);
        if (card.value === 'A') aces++;
    }

    while (score > 21 && aces > 0) {
        score -= 10;
        aces--;
    }

    return score;
}

function displayCard(card, hidden = false) {
    const cardEl = document.createElement('div');
    cardEl.className = 'card';

    if (hidden) {
        cardEl.classList.add('hidden');
        cardEl.textContent = '?';
    } else {
        const isRed = ['♥️', '♦️'].includes(card.suit);
        cardEl.classList.add(isRed ? 'red' : 'black');
        cardEl.textContent = card.value + card.suit;
    }

    return cardEl;
}

function updateDisplay(hideDealer = false) {
    const dealerCards = document.getElementById('dealerCards');
    const playerCards = document.getElementById('playerCards');

    dealerCards.innerHTML = '';
    playerCards.innerHTML = '';

    dealerHand.forEach((card, index) => {
        dealerCards.appendChild(displayCard(card, hideDealer && index === 1));
    });

    playerHand.forEach(card => {
        playerCards.appendChild(displayCard(card));
    });

    const playerScore = calculateScore(playerHand);
    document.getElementById('playerScore').textContent = `(${playerScore})`;

    if (!hideDealer) {
        const dealerScore = calculateScore(dealerHand);
        document.getElementById('dealerScore').textContent = `(${dealerScore})`;
    } else {
        document.getElementById('dealerScore').textContent = '';
    }
}

function dealBlackjack() {
    const bet = parseInt(document.getElementById('bjBet').value);

    if (bet > balance) {
        showBJMessage('❌ Недостаточно средств!', 'lose');
        return;
    }

    if (bet < 10) {
        showBJMessage('❌ Минимальная ставка: 10', 'lose');
        return;
    }

    currentBet = bet;
    updateBalance(-bet);

    createDeck();
    playerHand = [deck.pop(), deck.pop()];
    dealerHand = [deck.pop(), deck.pop()];

    gameActive = true;
    document.getElementById('hitBtn').disabled = false;
    document.getElementById('standBtn').disabled = false;
    document.getElementById('dealBtn').disabled = true;

    updateDisplay(true);
    showBJMessage('🎴 Карты розданы! Ваш ход.', '');

    // Проверка на блэкджек
    if (calculateScore(playerHand) === 21) {
        stand();
    }
}

function hit() {
    if (!gameActive) return;

    playerHand.push(deck.pop());
    updateDisplay(true);

    const playerScore = calculateScore(playerHand);

    if (playerScore > 21) {
        endGame('bust');
    } else if (playerScore === 21) {
        stand();
    }
}

function stand() {
    if (!gameActive) return;

    gameActive = false;
    document.getElementById('hitBtn').disabled = true;
    document.getElementById('standBtn').disabled = true;

    updateDisplay(false);

    // Дилер берет карты
    while (calculateScore(dealerHand) < 17) {
        dealerHand.push(deck.pop());
        updateDisplay(false);
    }

    const playerScore = calculateScore(playerHand);
    const dealerScore = calculateScore(dealerHand);

    if (dealerScore > 21) {
        endGame('dealer-bust');
    } else if (playerScore > dealerScore) {
        endGame('win');
    } else if (playerScore < dealerScore) {
        endGame('lose');
    } else {
        endGame('draw');
    }
}

function endGame(result) {
    gameActive = false;
    document.getElementById('hitBtn').disabled = true;
    document.getElementById('standBtn').disabled = true;
    document.getElementById('dealBtn').disabled = false;

    const playerScore = calculateScore(playerHand);
    const dealerScore = calculateScore(dealerHand);

    switch(result) {
        case 'win':
            updateBalance(currentBet * 2);
            showBJMessage(`🎉 Победа! Выигрыш: ${currentBet * 2} 💰`, 'win');
            break;
        case 'dealer-bust':
            updateBalance(currentBet * 2);
            showBJMessage(`🎊 Дилер перебрал! Выигрыш: ${currentBet * 2} 💰`, 'win');
            break;
        case 'lose':
            showBJMessage(`❌ Проигрыш: -${currentBet} 💰`, 'lose');
            break;
        case 'bust':
            showBJMessage(`💥 Перебор (${playerScore})! Проигрыш: -${currentBet} 💰`, 'lose');
            break;
        case 'draw':
            updateBalance(currentBet);
            showBJMessage(`🤝 Ничья! Ставка возвращена.`, 'draw');
            break;
    }
}

function showBJMessage(message, type) {
    const resultEl = document.getElementById('bjResult');
    resultEl.textContent = message;
    resultEl.className = `blackjack-result ${type}`;
}

function resetBalance() {
    updateBalance(500);
    showMessage('💸 Баланс пополнен на 500! 💰', 'win');
}

// Инициализация
document.getElementById('balance').textContent = balance;

document.getElementById('spinBtn').addEventListener('click', spinSlot);
document.getElementById('dealBtn').addEventListener('click', dealBlackjack);
document.getElementById('hitBtn').addEventListener('click', hit);
document.getElementById('standBtn').addEventListener('click', stand);
document.getElementById('resetBtn').addEventListener('click', resetBalance);

// Автообновление баланса
setInterval(() => {
    document.getElementById('balance').textContent = balance;
}, 100);
