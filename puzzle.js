class PuzzleSlider {
    constructor() {
        this.gridSize = 3;
        this.tiles = [];
        this.emptyIndex = null;
        this.moves = 0;
        this.startTime = null;
        this.timerInterval = null;
        this.isPlaying = false;
        this.bestTimes = JSON.parse(localStorage.getItem('bestPuzzleTimes')) || {};

        this.init();
    }

    init() {
        this.setupGrid();
        this.shuffle();
        this.updateStats();
        this.attachEvents();
        this.showBestTime();
    }

    setupGrid() {
        const grid = document.getElementById('puzzle-grid');
        grid.innerHTML = '';
        grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        const total = this.gridSize ** 2;
        this.tiles = Array.from({ length: total }, (_, i) => (i < total - 1 ? i + 1 : 0));
        this.emptyIndex = total - 1;

        this.tiles.forEach((num, idx) => {
            const tile = document.createElement('button');
            tile.className = num === 0 ? 'puzzle-tile empty' : 'puzzle-tile';
            tile.textContent = num || '';
            tile.addEventListener('click', () => this.move(idx));
            grid.appendChild(tile);
        });
    }

    attachEvents() {
        document.getElementById('new-game').addEventListener('click', () => this.newGame());
        document.getElementById('shuffle').addEventListener('click', () => this.shuffle());
        document.getElementById('solve').addEventListener('click', () => this.autoSolve());
        document.getElementById('hint-btn').addEventListener('click', () => this.showHint());

        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.gridSize = parseInt(btn.dataset.size);
                this.resetGame();
                this.init();
            });
        });

        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    handleKeyPress(e) {
        if (!this.isPlaying) return;
        const moves = { ArrowUp: this.gridSize, ArrowDown: -this.gridSize, ArrowLeft: 1, ArrowRight: -1 };
        let move = null;

        if (e.key in moves) {
            e.preventDefault();
            const row = Math.floor(this.emptyIndex / this.gridSize);
            const col = this.emptyIndex % this.gridSize;

            switch (e.key) {
                case 'ArrowUp': if (row < this.gridSize - 1) move = this.emptyIndex + this.gridSize; break;
                case 'ArrowDown': if (row > 0) move = this.emptyIndex - this.gridSize; break;
                case 'ArrowLeft': if (col < this.gridSize - 1) move = this.emptyIndex + 1; break;
                case 'ArrowRight': if (col > 0) move = this.emptyIndex - 1; break;
            }

            if (move !== null) this.move(move);
        }
    }

    move(idx) {
        if (!this.isAdjacent(idx)) return;
        if (!this.isPlaying) this.startGame();

        [this.tiles[idx], this.tiles[this.emptyIndex]] = [this.tiles[this.emptyIndex], this.tiles[idx]];
        this.emptyIndex = idx;
        this.moves++;
        this.refreshTiles();

        if (this.checkWin()) this.win();
    }

    isAdjacent(idx) {
        const er = Math.floor(this.emptyIndex / this.gridSize);
        const ec = this.emptyIndex % this.gridSize;
        const tr = Math.floor(idx / this.gridSize);
        const tc = idx % this.gridSize;

        return (Math.abs(er - tr) === 1 && ec === tc) || (Math.abs(ec - tc) === 1 && er === tr);
    }

    refreshTiles() {
        document.querySelectorAll('.puzzle-tile').forEach((tile, i) => {
            tile.textContent = this.tiles[i] || '';
            tile.className = this.tiles[i] === 0 ? 'puzzle-tile empty' : 'puzzle-tile';
        });
        this.updateStats();
    }

    shuffle() {
        this.resetGame();
        for (let i = 0; i < 1000; i++) {
            const moves = this.getAvailableMoves();
            const randomMove = moves[Math.floor(Math.random() * moves.length)];
            [this.tiles[randomMove], this.tiles[this.emptyIndex]] = [this.tiles[this.emptyIndex], this.tiles[randomMove]];
            this.emptyIndex = randomMove;
        }
        this.refreshTiles();
    }

    getAvailableMoves() {
        const moves = [];
        const row = Math.floor(this.emptyIndex / this.gridSize);
        const col = this.emptyIndex % this.gridSize;
        if (row > 0) moves.push(this.emptyIndex - this.gridSize);
        if (row < this.gridSize - 1) moves.push(this.emptyIndex + this.gridSize);
        if (col > 0) moves.push(this.emptyIndex - 1);
        if (col < this.gridSize - 1) moves.push(this.emptyIndex + 1);
        return moves;
    }

    startGame() {
        this.isPlaying = true;
        this.startTime = Date.now();
        this.timerInterval = setInterval(() => this.updateTimer(), 1000);
    }

    updateTimer() {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
        const seconds = String(elapsed % 60).padStart(2, '0');
        document.getElementById('timer').textContent = `${minutes}:${seconds}`;
    }

    updateStats() {
        document.getElementById('moves').textContent = this.moves;
    }

    showBestTime() {
        const key = `size${this.gridSize}`;
        document.getElementById('best-time').textContent = this.bestTimes[key] || '--:--';
    }

    checkWin() {
        return this.tiles.every((v, i) => (i === this.tiles.length - 1 ? v === 0 : v === i + 1));
    }

    win() {
        clearInterval(this.timerInterval);
        this.isPlaying = false;
        document.getElementById('success-message').classList.add('show');

        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const key = `size${this.gridSize}`;
        if (!this.bestTimes[key] || elapsed < this.parseTime(this.bestTimes[key])) {
            this.bestTimes[key] = this.formatTime(elapsed);
            localStorage.setItem('bestPuzzleTimes', JSON.stringify(this.bestTimes));
            this.showBestTime();
        }

        this.fireParticles();
    }

    fireParticles() {
        const container = document.querySelector('.game-container');
        for (let i = 0; i < 20; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            p.style.left = `${Math.random() * 100}%`;
            p.style.backgroundColor = `hsl(${Math.random() * 360}, 70%, 60%)`;
            container.appendChild(p);
            setTimeout(() => p.remove(), 2000);
        }
    }

    parseTime(str) {
        const [m, s] = str.split(':').map(Number);
        return m * 60 + s;
    }

    formatTime(seconds) {
        return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    }

    showHint() {
        if (!this.isPlaying) {
            document.getElementById('hint-message').textContent = 'Start a game to get a hint!';
            return;
        }

        const possible = this.getAvailableMoves();
        const best = possible[0];
        const tileNum = this.tiles[best];
        const row = Math.floor(best / this.gridSize) + 1;
        const col = (best % this.gridSize) + 1;
        document.getElementById('hint-message').textContent = `Try moving tile ${tileNum} at (${row}, ${col})`;

        const tile = document.querySelectorAll('.puzzle-tile')[best];
        tile.style.boxShadow = '0 0 15px #00ff88';
        setTimeout(() => tile.style.boxShadow = '', 1500);
    }

    autoSolve() {
        if (!this.isPlaying) return;
        const moves = this.getAvailableMoves();
        if (moves.length > 0) {
            this.move(moves[Math.floor(Math.random() * moves.length)]);
            setTimeout(() => this.autoSolve(), 200);
        }
    }

    newGame() {
        this.resetGame();
        this.init();
    }

    resetGame() {
        clearInterval(this.timerInterval);
        this.isPlaying = false;
        this.moves = 0;
        document.getElementById('timer').textContent = '00:00';
        document.getElementById('success-message').classList.remove('show');
        document.getElementById('hint-message').textContent = '';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PuzzleSlider();
});
