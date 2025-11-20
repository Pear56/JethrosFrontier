import * as THREE from 'three';
import { World } from './world.js';
import { Player } from './player.js';
import { UIManager } from './ui.js';

class Game {
    constructor() {
        // Setup Three.js
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.y = 2; // Eye height

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        
        // Inject canvas
        const container = document.getElementById('game-container');
        const oldCanvas = document.getElementById('game-canvas');
        if (oldCanvas) oldCanvas.remove();
        
        this.renderer.domElement.id = 'game-canvas';
        container.insertBefore(this.renderer.domElement, container.firstChild);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(50, 100, 50);
        dirLight.castShadow = true;
        this.scene.add(dirLight);

        this.lastTime = 0;
        this.isRunning = false;
        
        this.world = new World(this.scene);
        this.player = new Player(this.world, this.camera, document.body);
        this.ui = new UIManager(this.player);

        this.init();
    }

    init() {
        window.addEventListener('resize', () => this.resize());
        
        // Bind UI buttons
        document.getElementById('btn-start').addEventListener('click', () => this.startGame('survival'));
        document.getElementById('btn-creative').addEventListener('click', () => this.startGame('creative'));
        document.getElementById('btn-load').addEventListener('click', () => this.loadGame());
        document.getElementById('btn-save-game').addEventListener('click', () => this.saveGame());
        
        // Remove old input listeners if any (handled by Player class now)
    }

    resize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.ui.render(); 
    }

    startGame(mode) {
        console.log(`Starting game in ${mode} mode`);
        this.player.setMode(mode);
        this.world.generate();
        this.ui.hideMenu();
        this.ui.showHUD();
        this.isRunning = true;
        
        // Lock pointer immediately if user clicked start
        // this.player.controls.lock(); // Removed as we use custom control now
        document.body.requestPointerLock();
        
        this.renderer.setAnimationLoop((t) => this.loop(t));
    }

    loop(timestamp) {
        if (!this.isRunning) return;

        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;
        
        // Cap dt to avoid huge jumps
        const dt = Math.min(deltaTime, 0.1);

        this.update(dt);
        this.render();
    }

    update(dt) {
        this.player.update(dt);
        this.world.update(dt, this.player);
        this.ui.update(dt);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
        // UI is HTML overlay, no canvas render needed
    }

    saveGame() {
        const data = {
            player: {
                position: this.camera.position,
                stats: this.player.stats,
                inventory: this.player.inventory,
                mode: this.player.mode
            },
            world: {
                seed: this.world.seed,
                // Saving chunks with meshes is hard. For now, just save seed and regenerate.
                // Or save modified blocks.
                // For this demo, we just save player stats.
            }
        };
        localStorage.setItem('jethro_save', JSON.stringify(data));
        alert('Game Saved!');
    }

    loadGame() {
        const json = localStorage.getItem('jethro_save');
        if (!json) {
            alert('No save found!');
            return;
        }
        
        const data = JSON.parse(json);
        
        // Restore Player
        this.camera.position.copy(data.player.position);
        this.player.stats = data.player.stats;
        this.player.inventory = data.player.inventory;
        this.player.mode = data.player.mode;
        
        this.startGame(this.player.mode);
    }
}

// Start
new Game();
