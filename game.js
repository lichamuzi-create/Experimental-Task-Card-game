const groups = ['A', 'B', 'C', 'D'];
const currentGroup = groups[Math.floor(Math.random() * groups.length)];
const isComp = (currentGroup === 'C' || currentGroup === 'D'); 

let score = 0;
let currentRound = 1;
const MAX_ROUNDS = 15; 
let timeLeft = 60;
let popupStayDuration = 0;
let popupStartTime = 0;
let gameActive = false;
let bgMusic;

const cardSequence = Array.from({ length: MAX_ROUNDS }, () => Math.round(Math.random()));

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 375, height: 667,
    transparent: true,
    dom: { createContainer: true }, 
    resolution: window.devicePixelRatio || 2,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: { preload: preload, create: create }
};

const game = new Phaser.Game(config);

function preload() {
    this.load.image('cardBack', 'assets/photo/card_back.png');
    this.load.image('cardRed', 'assets/photo/card_red.png');
    this.load.image('cardBlack', 'assets/photo/card_black.png');
    this.load.image('iconCorrect', 'assets/photo/mark.png');   
    this.load.image('iconIncorrect', 'assets/photo/cross.png'); 
    this.load.image('crown', 'assets/photo/crown.png');
    this.load.image('poker1', 'assets/photo/poker1.png');
    this.load.image('poker2', 'assets/photo/poker2.png');
    this.load.image('chess', 'assets/photo/chess.png');
    this.load.audio('casualBGM', 'assets/music/bedazzled.wav');
    this.load.audio('compBGM', 'assets/music/time to puzzle_Master.ogg');
}

function create() {
    showWelcomeScreen.call(this);
}

function showWelcomeScreen() {
    this.children.removeAll();
    const musicKey = isComp ? 'compBGM' : 'casualBGM';
    const startMusic = () => {
        if (!bgMusic) {
            bgMusic = this.sound.add(musicKey, { loop: true, volume: 0.4 });
            bgMusic.play();
        } else if (!bgMusic.isPlaying) {
            bgMusic.play();
        }
    };

    try {
        startMusic();
    } catch (e) {
        console.log("Autoplay blocked, waiting for interaction.");
    }

    if (this.sound.context.state !== 'running') {
        const resumeAudio = () => {
            this.sound.context.resume().then(() => {
                startMusic(); 
                window.removeEventListener('click', resumeAudio);
                window.removeEventListener('touchstart', resumeAudio);
            });
        };
        window.addEventListener('click', resumeAudio);
        window.addEventListener('touchstart', resumeAudio);
    }

    const modeText = isComp 
        ? "THIS IS A COMPETITIVE CHALLENGE. YOUR SCORE WILL BE RANKED AGAINST OTHER PLAYERS, AND THE TOP 10% WILL RECEIVE A SECRET REWARD FROM CHAMUZI!" 
        : "THIS IS JUST A SIMPLE CARD GAME, PLEASE RELAX AND ENJOY IT. THE RESULTS ARE FOR ENTERTAINMENT PURPOSES ONLY.";

    const html = `
        <div class="game-ui">
            <div class="title-group">
                <div class="title-text-wrap">
                    <img src="assets/photo/crown.png" class="img-crown">
                    <img src="assets/photo/poker2.png" class="img-poker2">
                    <img src="assets/photo/chess.png" class="img-chess">
                    <p class="game-word">GAME</p>
                    <p class="challenge-word">CHALLENGE</p>

                </div>
            </div>

            <div class="orange-container">
                <b style="font-size: 16px;">Rules:</b><br>
                1. A face-down card is in the center.<br>
                2. Predict Red or Black and choose.<br>
                3. Correct = 1 pt; Incorrect = 0 pt.<br>
                4. ${MAX_ROUNDS} rounds in total. Try for high score.<br>
                5. <u>Count and report your score in the survey later. We are unable to record your scores.</u>
            </div>

            <div class="footer-text">${modeText}</div>
            
            <button id="next-btn" class="btn-orange">NEXT</button>
        </div>
    `;

    this.welcomeUI = this.add.dom(187, 310).createFromHTML(html);

    document.getElementById('next-btn').addEventListener('click', () => {
        if (this.sound.context.state !== 'running') {
            this.sound.context.resume().then(() => startMusic());
        }
        if (this.welcomeUI) this.welcomeUI.destroy();
        if (currentGroup === 'B' || currentGroup === 'D') showIntegrityPopup.call(this);
        else startGameLoop.call(this);
    });
}

function showIntegrityPopup() {
    popupStartTime = performance.now();
    
    const html = `
        <style>
            .relative-box {
                position: relative;
                text-align: center;
                padding: 35px 20px;
                background-color: #f37b43;
                border-radius: 12px;
                color: white;
                width: 300px;
                box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            }
            .corner-poker {
                position: absolute;
                width: 60px;    
                top: -25px;     
                right: -10px;   /
                transform: rotate(15deg); 
                z-index: 100;
            }
        </style>
        <div class="game-ui">
            <div class="relative-box">
                <img src="assets/photo/poker1.png" class="corner-poker">
                
                <p style="font-size: 18px; font-weight: bold; line-height: 1.4; font-family: Arial; margin: 0;">
                    Please play fairly.<br>
                    All scores are guaranteed to be authentic.
                </p>
            </div>
            <button id="agree-btn" class="btn-orange">AGREE</button>
        </div>
    `;

    this.integrityUI = this.add.dom(187, 300).createFromHTML(html);

    document.getElementById('agree-btn').addEventListener('click', () => {
        popupStayDuration = (performance.now() - popupStartTime) / 1000;
        if (this.integrityUI) this.integrityUI.destroy();
        startGameLoop.call(this);
    });
}

function startGameLoop() {
    this.children.removeAll();
    gameActive = true;
    const statusHtml = `<div id="status" class="game-ui" style="font-size: 18px; font-weight: bold; color: #000;">Time: 60s | Round: 1/${MAX_ROUNDS}</div>`;
    this.statusUI = this.add.dom(187, 45).createFromHTML(statusHtml);

    const controlsHtml = `
        <div class="game-controls">
            <button id="btn-red" class="btn-orange" style="width: 100px; padding: 8px 0;">RED</button>
            <button id="btn-black" class="btn-orange" style="width: 100px; padding: 8px 0;">BLACK</button>
        </div>
    `;
    this.controlsUI = this.add.dom(187, 540).createFromHTML(controlsHtml);

    const countdown = setInterval(() => {
        if (!gameActive) { clearInterval(countdown); return; }
        timeLeft--;
        const statusElem = document.getElementById('status');
        if (statusElem) statusElem.innerHTML = `Time: ${timeLeft}s | Round: ${currentRound}/${MAX_ROUNDS}`;
        if (timeLeft <= 0) finishGame.call(this);
    }, 1000);

    const card = this.add.image(187, 300, 'cardBack').setScale(0.8);
    const feedbackIcon = this.add.image(187, 300, 'iconCorrect').setScale(0.18).setAlpha(0).setDepth(10); 

    const btnRed = document.getElementById('btn-red');
    const btnBlack = document.getElementById('btn-black');

    const handleGuess = (guess) => {
        if (!gameActive) return;
        const actual = cardSequence[currentRound - 1]; 
        const isCorrect = (guess === actual);
        if (isCorrect) score++;
        card.setTexture(actual === 1 ? 'cardRed' : 'cardBlack');
        feedbackIcon.setTexture(isCorrect ? 'iconCorrect' : 'iconIncorrect').setAlpha(1);
        btnRed.disabled = true; btnBlack.disabled = true;
        setTimeout(() => {
            feedbackIcon.setAlpha(0);
            if (currentRound >= MAX_ROUNDS) {
                if (this.controlsUI) this.controlsUI.destroy();
                finishGame.call(this);
            } else {
                currentRound++;
                card.setTexture('cardBack');
                btnRed.disabled = false; btnBlack.disabled = false;
            }
        }, 1200);
    };

    btnRed.addEventListener('click', () => handleGuess(1));
    btnBlack.addEventListener('click', () => handleGuess(0));
}

function finishGame() {
    gameActive = false;
    this.children.removeAll();
    if (this.statusUI) this.statusUI.destroy();
    const html = `
        <div class="game-ui">
            <h1 style="font-size: 36px; margin-bottom: 5px;">Game Over!</h1>
            <p style="font-size: 16px; font-weight: bold; font-family: Arial;">Thank you for participating!</p>
            <button id="submit-btn" class="btn-orange">Return to Survey</button>
        </div>
    `;
    this.add.dom(187, 300).createFromHTML(html);
    document.getElementById('submit-btn').addEventListener('click', () => {
        const payload = { group: currentGroup, score: score, time: parseFloat(popupStayDuration.toFixed(1)), finished: true };
        window.parent.postMessage(JSON.stringify(payload), "*");
    });
}