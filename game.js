// चरा उड Game - Main Class
class FlappyBirdGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Make canvas responsive
        this.setupResponsiveCanvas();
        
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Game state
        this.gameState = 'start';
        this.score = 0;
        this.bestScore = localStorage.getItem('charaUdBestScore') || 0;
        
        // Game objects
        this.bird = new Bird(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.pipeInterval = 100;
        
        // Game settings
        this.gravity = 0.4;
        this.pipeSpeed = 1.8;
        this.pipeGap = 180;
        
        // Audio
        this.gameOverSound = new Audio('game over.mp3');
        this.backgroundMusic = new Audio('background.mp3'); // We'll create this or use a placeholder
        this.backgroundMusic.loop = true;
        this.backgroundMusic.volume = 0.3;
        this.hopSound = new Audio('hop.mp3'); // Hop sound effect
        this.musicEnabled = localStorage.getItem('charaUdMusicEnabled') !== 'false';
        this.soundEnabled = localStorage.getItem('charaUdSoundEnabled') !== 'false';
        
        // Performance optimization flags
        this.backgroundDrawn = false;
        this.lastTime = 0;
        
        this.init();
    }
    
    setupResponsiveCanvas() {
        // Set base dimensions
        this.baseWidth = 400;
        this.baseHeight = 600;
        
        // Calculate responsive dimensions
        this.calculateCanvasSize();
        
        // Set canvas dimensions
        this.canvas.width = this.canvasWidth;
        this.canvas.height = this.canvasHeight;
        
        // Add resize listener
        window.addEventListener('resize', () => {
            this.calculateCanvasSize();
            this.canvas.width = this.canvasWidth;
            this.canvas.height = this.canvasHeight;
            this.width = this.canvasWidth;
            this.height = this.canvasHeight;
            
            // Reset bird position
            if (this.bird) {
                this.bird.reset(this.width / 4, this.height / 2);
            }
        });
    }
    
    calculateCanvasSize() {
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        const maxWidth = Math.min(windowWidth * 0.9, 500);
        const maxHeight = Math.min(windowHeight * 0.7, 700);
        
        // Maintain aspect ratio
        const aspectRatio = this.baseWidth / this.baseHeight;
        
        if (maxWidth / aspectRatio <= maxHeight) {
            this.canvasWidth = maxWidth;
            this.canvasHeight = maxWidth / aspectRatio;
        } else {
            this.canvasHeight = maxHeight;
            this.canvasWidth = maxHeight * aspectRatio;
        }
        
        // Set minimum size
        this.canvasWidth = Math.max(this.canvasWidth, 300);
        this.canvasHeight = Math.max(this.canvasHeight, 450);
    }

    init() {
        this.setupEventListeners();
        this.setupMusicControls();
        this.updateUI();
        this.gameLoop();
    }
    
    setupMusicControls() {
        // Try to play background music (will fail silently if file doesn't exist)
        if (this.musicEnabled) {
            this.playBackgroundMusic();
        }
        
        // Add music toggle button
        this.createMusicToggle();
    }
    
    playBackgroundMusic() {
        if (this.musicEnabled && this.backgroundMusic) {
            this.backgroundMusic.play().catch(e => {
                console.log("Background music not available:", e);
                // Create a simple tone as fallback
                this.createFallbackMusic();
            });
        }
    }
    
    stopBackgroundMusic() {
        if (this.backgroundMusic) {
            this.backgroundMusic.pause();
            this.backgroundMusic.currentTime = 0;
        }
    }
    
    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        localStorage.setItem('charaUdMusicEnabled', this.musicEnabled);
        
        if (this.musicEnabled) {
            this.playBackgroundMusic();
        } else {
            this.stopBackgroundMusic();
        }
        
        this.updateMusicButton();
    }
    
    createMusicToggle() {
        const musicButton = document.createElement('button');
        musicButton.id = 'musicToggle';
        musicButton.innerHTML = this.musicEnabled ? '🔊' : '🔇';
        musicButton.className = 'music-toggle';
        musicButton.onclick = () => this.toggleMusic();
        
        const soundButton = document.createElement('button');
        soundButton.id = 'soundToggle';
        soundButton.innerHTML = this.soundEnabled ? '🔊' : '🔇';
        soundButton.className = 'sound-toggle';
        soundButton.onclick = () => this.toggleSound();
        
        const header = document.querySelector('.game-header');
        header.appendChild(musicButton);
        header.appendChild(soundButton);
        
        this.updateMusicButton();
        this.updateSoundButton();
    }
    
    updateMusicButton() {
        const musicButton = document.getElementById('musicToggle');
        if (musicButton) {
            musicButton.innerHTML = this.musicEnabled ? '🎵' : '🔇';
            musicButton.title = this.musicEnabled ? 'Mute Background Music' : 'Enable Background Music';
        }
    }
    
    updateSoundButton() {
        const soundButton = document.getElementById('soundToggle');
        if (soundButton) {
            soundButton.innerHTML = this.soundEnabled ? '🔊' : '🔇';
            soundButton.title = this.soundEnabled ? 'Mute Sound Effects' : 'Enable Sound Effects';
        }
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        localStorage.setItem('charaUdSoundEnabled', this.soundEnabled);
        this.updateSoundButton();
    }
    
    playHopSound() {
        if (this.soundEnabled) {
            if (this.hopSound) {
                this.hopSound.currentTime = 0;
                this.hopSound.play().catch(e => {
                    console.log("Hop sound not available, using fallback");
                    this.createHopSoundFallback();
                });
            } else {
                this.createHopSoundFallback();
            }
        }
    }
    
    createHopSoundFallback() {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            // Create a quick "hop" sound - short burst of higher frequency
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // Higher pitch
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
            
        } catch (e) {
            console.log("Web Audio API not supported for hop sound");
        }
    }
    
    createFallbackMusic() {
        // Create a simple background melody using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(220, audioContext.currentTime); // A3 note
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.05, audioContext.currentTime); // Lower volume for background
            
            // Create a gentle melody
            const melody = [220, 246.94, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94]; // A, B, C, D, E, D, C, B
            let noteIndex = 0;
            
            const playNote = () => {
                if (this.musicEnabled) {
                    oscillator.frequency.setValueAtTime(melody[noteIndex], audioContext.currentTime);
                    noteIndex = (noteIndex + 1) % melody.length;
                    setTimeout(playNote, 1500); // Play each note for 1.5 seconds
                }
            };
            
            oscillator.start();
            playNote();
            
        } catch (e) {
            console.log("Web Audio API not supported for background music");
        }
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleInput();
            }
        });
        
        this.canvas.addEventListener('click', () => this.handleInput());
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.handleInput();
        });
        
        document.getElementById('startButton').addEventListener('click', () => this.startGame());
        document.getElementById('restartButton').addEventListener('click', () => this.restartGame());
        document.getElementById('homeButton').addEventListener('click', () => this.goHome());
    }
    
    handleInput() {
        if (this.gameState === 'start') {
            this.startGame();
        } else if (this.gameState === 'playing') {
            this.bird.jump();
        } else if (this.gameState === 'gameOver') {
            this.restartGame();
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.bird.reset(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.updateUI();
    }
    
    restartGame() {
        this.startGame();
    }
    
    goHome() {
        this.gameState = 'start';
        this.bird.reset(this.width / 4, this.height / 2);
        this.pipes = [];
        this.pipeTimer = 0;
        this.updateUI();
    }
    
    gameLoop(currentTime = 0) {
        if (!this.lastTime) this.lastTime = currentTime;
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime >= 16.67) {
            this.update(deltaTime);
            this.render();
            this.lastTime = currentTime;
        }
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        this.bird.update(this.gravity);
        this.updatePipes();
        this.checkCollisions();
        this.updateScore();
    }
    
    updatePipes() {
        this.pipeTimer++;
        if (this.pipeTimer >= this.pipeInterval) {
            this.addPipe();
            this.pipeTimer = 0;
        }
        
        for (let i = this.pipes.length - 1; i >= 0; i--) {
            const pipe = this.pipes[i];
            pipe.update(this.pipeSpeed);
            if (pipe.x + pipe.width < -50) {
                this.pipes.splice(i, 1);
            }
        }
    }
    
    addPipe() {
        if (this.pipes.length > 8) {
            return;
        }
        
        const pipeHeight = Math.random() * (this.height - this.pipeGap - 120) + 60;
        this.pipes.push(new Pipe(this.width, pipeHeight, this.pipeGap));
    }
    
    checkCollisions() {
        if (this.bird.y + this.bird.height >= this.height - 50 || this.bird.y <= 0) {
            this.gameOver();
            return;
        }
        
        for (let pipe of this.pipes) {
            if (pipe.x > this.bird.x + 100 || pipe.x + pipe.width < this.bird.x - 50) {
                continue;
            }
            if (this.bird.collidesWith(pipe)) {
                this.gameOver();
                return;
            }
        }
    }
    
    updateScore() {
        for (let pipe of this.pipes) {
            if (!pipe.scored && pipe.x + pipe.width < this.bird.x) {
                pipe.scored = true;
                this.score++;
                this.updateUI();
            }
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        // Stop background music
        this.stopBackgroundMusic();
        
        // Play game over sound
        if (this.gameOverSound) {
            this.gameOverSound.currentTime = 0;
            this.gameOverSound.play().catch(e => console.log("Audio blocked:", e));
        }

        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('charaUdBestScore', this.bestScore);
        }
        this.updateUI();
        
        // Enhanced game over screen with animations
        this.showGameOverScreen();
    }
    
    showGameOverScreen() {
        const gameOverScreen = document.getElementById('gameOverScreen');
        if (gameOverScreen) {
            gameOverScreen.style.display = 'block';
            gameOverScreen.style.visibility = 'visible';
            gameOverScreen.style.opacity = '1';
            
            // Add screen shake effect
            document.body.style.animation = 'screenShake 0.5s ease-in-out';
            setTimeout(() => {
                document.body.style.animation = '';
            }, 500);
            
            // Add confetti effect for new high score
            if (this.score > 0 && this.score === this.bestScore) {
                this.createConfetti();
            }
        }
    }
    
    createConfetti() {
        const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];
        const confettiCount = 50;
        
        for (let i = 0; i < confettiCount; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.style.position = 'fixed';
                confetti.style.width = '10px';
                confetti.style.height = '10px';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.left = Math.random() * window.innerWidth + 'px';
                confetti.style.top = '-10px';
                confetti.style.borderRadius = '50%';
                confetti.style.pointerEvents = 'none';
                confetti.style.zIndex = '9999';
                confetti.style.animation = 'confettiFall 3s linear forwards';
                
                document.body.appendChild(confetti);
                
                setTimeout(() => {
                    confetti.remove();
                }, 3000);
            }, i * 50);
        }
    }
    
    updateUI() {
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('best-score').textContent = this.bestScore;
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-best-score').textContent = this.bestScore;
        
        // Show achievement if new high score
        const achievement = document.getElementById('achievement');
        if (achievement) {
            if (this.score > 0 && this.score === this.bestScore) {
                achievement.style.display = 'block';
            } else {
                achievement.style.display = 'none';
            }
        }
        
        const startScreen = document.getElementById('startScreen');
        const gameOverScreen = document.getElementById('gameOverScreen');
        const body = document.body;
        
        body.classList.remove('game-playing', 'game-over');
        
        if (this.gameState === 'start') {
            startScreen.style.display = 'block';
            gameOverScreen.style.display = 'none';
        } else if (this.gameState === 'playing') {
            body.classList.add('game-playing');
            startScreen.style.display = 'none';
            gameOverScreen.style.display = 'none';
        } else if (this.gameState === 'gameOver') {
            body.classList.add('game-over');
            startScreen.style.display = 'none';
            gameOverScreen.style.display = 'block';
        }
    }
    
    render() {
        // Clear canvas with gradient background
        this.drawSkyGradient();
        
        // Draw animated background elements
        this.drawBackground();
        
        // Draw pipes with shadows
        for (let pipe of this.pipes) {
            pipe.render(this.ctx);
        }
        
        // Draw bird with enhanced graphics
        this.bird.render(this.ctx);
        
        // Draw particles if any
        this.drawParticles();
    }
    
    drawBackground() {
        // Draw animated clouds
        this.drawAnimatedClouds();
        
        // Draw enhanced ground
        this.drawEnhancedGround();
        
        // Draw mountains in background
        this.drawMountains();
    }
    
    drawSkyGradient() {
        // Create beautiful sky gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#87CEEB'); // Sky blue
        gradient.addColorStop(0.7, '#98FB98'); // Light green
        gradient.addColorStop(1, '#90EE90'); // Light green bottom
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    
    drawAnimatedClouds() {
        const time = Date.now() * 0.0005; // Slow animation
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        
        // Multiple clouds with different positions and sizes
        const clouds = [
            { x: 50 + Math.sin(time) * 10, y: 80, size: 30 },
            { x: 200 + Math.sin(time * 0.7) * 15, y: 60, size: 25 },
            { x: 320 + Math.sin(time * 1.2) * 8, y: 100, size: 35 },
            { x: 150 + Math.sin(time * 0.5) * 12, y: 120, size: 20 }
        ];
        
        for (let cloud of clouds) {
            this.drawCloud(cloud.x, cloud.y, cloud.size);
        }
    }
    
    drawCloud(x, y, size) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.5, y, size * 0.8, 0, Math.PI * 2);
        this.ctx.arc(x + size, y, size * 0.6, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.3, y - size * 0.3, size * 0.7, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawMountains() {
        // Draw distant mountains
        this.ctx.fillStyle = 'rgba(139, 69, 19, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height - 100);
        this.ctx.lineTo(100, this.height - 150);
        this.ctx.lineTo(200, this.height - 120);
        this.ctx.lineTo(300, this.height - 180);
        this.ctx.lineTo(400, this.height - 140);
        this.ctx.lineTo(400, this.height - 50);
        this.ctx.lineTo(0, this.height - 50);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    drawEnhancedGround() {
        // Draw ground with texture
        const groundHeight = 50;
        const groundY = this.height - groundHeight;
        
        // Ground base
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(0, groundY, this.width, groundHeight);
        
        // Grass layer
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(0, groundY, this.width, 15);
        
        // Grass details
        this.ctx.strokeStyle = '#32CD32';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < this.width; i += 20) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, groundY);
            this.ctx.lineTo(i + 5, groundY - 8);
            this.ctx.moveTo(i + 10, groundY);
            this.ctx.lineTo(i + 15, groundY - 6);
            this.ctx.stroke();
        }
        
        // Ground texture lines
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < this.width; i += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, groundY + 15);
            this.ctx.lineTo(i + 20, groundY + 25);
            this.ctx.stroke();
        }
    }
    
    drawParticles() {
        // Add floating particles for atmosphere
        if (Math.random() < 0.1) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            this.ctx.beginPath();
            this.ctx.arc(Math.random() * this.width, Math.random() * this.height * 0.7, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawClouds() {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        const clouds = [
            { x: 50, y: 80, size: 30 },
            { x: 200, y: 60, size: 25 },
            { x: 320, y: 100, size: 35 }
        ];
        
        for (let cloud of clouds) {
            this.ctx.beginPath();
            this.ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size * 0.5, cloud.y, cloud.size * 0.8, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + cloud.size, cloud.y, cloud.size * 0.6, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}

// Pipe class
class Pipe {
    constructor(x, topHeight, gap) {
        this.x = x;
        this.width = 50;
        this.topHeight = topHeight;
        this.gap = gap;
        this.bottomY = topHeight + gap;
        this.bottomHeight = 600 - this.bottomY;
        this.scored = false;
    }
    
    get y() {
        return 0;
    }
    
    get height() {
        return this.topHeight;
    }
    
    update(speed) {
        this.x -= speed;
    }
    
    render(ctx) {
        // Draw shadow first
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(this.x + 3, 0, this.width, this.topHeight);
        ctx.fillRect(this.x + 3, this.bottomY, this.width, this.bottomHeight);
        
        // Draw top pipe with gradient
        const topGradient = ctx.createLinearGradient(this.x, 0, this.x + this.width, 0);
        topGradient.addColorStop(0, '#32CD32');
        topGradient.addColorStop(0.5, '#228B22');
        topGradient.addColorStop(1, '#006400');
        
        ctx.fillStyle = topGradient;
        ctx.fillRect(this.x, 0, this.width, this.topHeight);
        
        // Draw top pipe cap with shine
        const capGradient = ctx.createLinearGradient(this.x - 5, this.topHeight - 20, this.x + this.width + 5, this.topHeight);
        capGradient.addColorStop(0, '#90EE90');
        capGradient.addColorStop(0.5, '#32CD32');
        capGradient.addColorStop(1, '#228B22');
        
        ctx.fillStyle = capGradient;
        ctx.fillRect(this.x - 5, this.topHeight - 20, this.width + 10, 20);
        
        // Draw bottom pipe with gradient
        const bottomGradient = ctx.createLinearGradient(this.x, this.bottomY, this.x + this.width, this.bottomY + this.bottomHeight);
        bottomGradient.addColorStop(0, '#32CD32');
        bottomGradient.addColorStop(0.5, '#228B22');
        bottomGradient.addColorStop(1, '#006400');
        
        ctx.fillStyle = bottomGradient;
        ctx.fillRect(this.x, this.bottomY, this.width, this.bottomHeight);
        
        // Draw bottom pipe cap with shine
        ctx.fillStyle = capGradient;
        ctx.fillRect(this.x - 5, this.bottomY, this.width + 10, 20);
        
        // Add pipe highlights
        ctx.strokeStyle = '#90EE90';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, 0, this.width, this.topHeight);
        ctx.strokeRect(this.x, this.bottomY, this.width, this.bottomHeight);
        
        // Add decorative lines
        ctx.strokeStyle = '#32CD32';
        ctx.lineWidth = 1;
        for (let i = 0; i < this.topHeight; i += 15) {
            ctx.beginPath();
            ctx.moveTo(this.x + 5, i);
            ctx.lineTo(this.x + this.width - 5, i);
            ctx.stroke();
        }
        for (let i = this.bottomY; i < this.bottomY + this.bottomHeight; i += 15) {
            ctx.beginPath();
            ctx.moveTo(this.x + 5, i);
            ctx.lineTo(this.x + this.width - 5, i);
            ctx.stroke();
        }
    }
}

// Bird class
class Bird {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 25;
        this.height = 20;
        this.velocity = 0;
        this.rotation = 0;
    }
    
    update(gravity) {
        this.velocity += gravity;
        this.y += this.velocity;
        this.rotation = Math.min(Math.max(this.velocity * 3, -30), 30);
    }
    
    jump() {
        this.velocity = -7;
        // Play hop sound
        if (window.game && window.game.playHopSound) {
            window.game.playHopSound();
        }
    }
    
    reset(x, y) {
        this.x = x;
        this.y = y;
        this.velocity = 0;
        this.rotation = 0;
    }
    
    collidesWith(pipe) {
        if (this.x < pipe.x + pipe.width &&
            this.x + this.width > pipe.x &&
            this.y < pipe.topHeight &&
            this.y + this.height > 0) {
            return true;
        }
        
        if (this.x < pipe.x + pipe.width &&
            this.x + this.width > pipe.x &&
            this.y < pipe.bottomY + pipe.bottomHeight &&
            this.y + this.height > pipe.bottomY) {
            return true;
        }
        
        return false;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation * Math.PI / 180);
        
        // Draw shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(-this.width / 2 + 2, -this.height / 2 + 2, this.width, this.height);
        
        // Draw bird body with gradient
        const bodyGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.width / 2);
        bodyGradient.addColorStop(0, '#FFD700');
        bodyGradient.addColorStop(0.7, '#FFA500');
        bodyGradient.addColorStop(1, '#FF8C00');
        
        ctx.fillStyle = bodyGradient;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        // Draw bird head with gradient
        const headGradient = ctx.createRadialGradient(this.width / 4, -this.height / 4, 0, this.width / 4, -this.height / 4, this.width / 3);
        headGradient.addColorStop(0, '#FFE55C');
        headGradient.addColorStop(0.7, '#FFA500');
        headGradient.addColorStop(1, '#FF8C00');
        
        ctx.fillStyle = headGradient;
        ctx.beginPath();
        ctx.arc(this.width / 4, -this.height / 4, this.width / 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw eye with shine
        ctx.fillStyle = '#000';
        ctx.fillRect(this.width / 3 - 2, -this.height / 3 - 2, 4, 4);
        
        // Eye shine
        ctx.fillStyle = '#FFF';
        ctx.fillRect(this.width / 3 - 1, -this.height / 3 - 1, 2, 2);
        
        // Draw beak with gradient
        const beakGradient = ctx.createLinearGradient(this.width / 2, -this.height / 6, this.width / 2 + 8, -this.height / 6 + 4);
        beakGradient.addColorStop(0, '#FFD700');
        beakGradient.addColorStop(1, '#FF8C00');
        
        ctx.fillStyle = beakGradient;
        ctx.fillRect(this.width / 2, -this.height / 6, 8, 4);
        
        // Draw wing with gradient and animation
        const wingGradient = ctx.createLinearGradient(-this.width / 6, -this.height / 6, -this.width / 6 + this.width / 2, -this.height / 6 + this.height / 2);
        wingGradient.addColorStop(0, '#FFA500');
        wingGradient.addColorStop(0.5, '#FF8C00');
        wingGradient.addColorStop(1, '#FF6347');
        
        ctx.fillStyle = wingGradient;
        ctx.fillRect(-this.width / 6, -this.height / 6, this.width / 2, this.height / 2);
        
        // Wing details
        ctx.strokeStyle = '#FF6347';
        ctx.lineWidth = 1;
        ctx.strokeRect(-this.width / 6, -this.height / 6, this.width / 2, this.height / 2);
        
        // Add wing feathers
        ctx.strokeStyle = '#FF8C00';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-this.width / 6 + i * 4, -this.height / 6);
            ctx.lineTo(-this.width / 6 + i * 4 + 2, -this.height / 6 + this.height / 2);
            ctx.stroke();
        }
        
        // Draw tail
        ctx.fillStyle = '#FF8C00';
        ctx.beginPath();
        ctx.moveTo(-this.width / 2, this.height / 4);
        ctx.lineTo(-this.width / 2 - 8, this.height / 4 + 4);
        ctx.lineTo(-this.width / 2, this.height / 4 + 8);
        ctx.closePath();
        ctx.fill();
        
        // Add body highlights
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1;
        ctx.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        ctx.restore();
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    window.game = new FlappyBirdGame();
});
