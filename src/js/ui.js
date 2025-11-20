export class UIManager {
    constructor(player) {
        this.player = player;
        
        // Elements
        this.mainMenu = document.getElementById('main-menu');
        this.hud = document.getElementById('hud');
        this.fpsCounter = document.getElementById('fps-counter');
        
        this.bars = {
            health: document.getElementById('bar-health'),
            // hunger: document.getElementById('bar-hunger'),
            // thirst: document.getElementById('bar-thirst'),
            temp: document.getElementById('bar-temp')
        };

        this.timeDisplay = document.createElement('div');
        this.timeDisplay.id = 'time-display';
        this.timeDisplay.style.position = 'absolute';
        this.timeDisplay.style.top = '10px';
        this.timeDisplay.style.right = '10px';
        this.timeDisplay.style.color = 'white';
        this.timeDisplay.style.fontSize = '16px';
        this.timeDisplay.style.fontWeight = 'bold';
        this.hud.appendChild(this.timeDisplay);

        this.hotbar = document.getElementById('hotbar');
        this.initHotbar();
    }

    initHotbar() {
        this.hotbar.innerHTML = '';
        for(let i=0; i<9; i++) {
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.dataset.index = i;
            slot.innerHTML = `<span class="slot-count">${i+1}</span>`;
            this.hotbar.appendChild(slot);
        }
    }

    hideMenu() {
        this.mainMenu.classList.add('hidden');
    }

    showHUD() {
        this.hud.classList.remove('hidden');
    }

    update(dt) {
        // Update FPS (simplified)
        this.fpsCounter.innerText = Math.round(1/dt);

        // Update Time
        const time = this.player.world.time;
        const day = this.player.world.dayCount;
        const hours = Math.floor(time / 100);
        const minutes = Math.floor((time % 100) * 0.6);
        const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        this.timeDisplay.innerText = `Day ${day} - ${timeStr}`;

        // Update Bars
        const stats = this.player.stats;
        this.updateBar(this.bars.health, stats.health, stats.maxHealth);
        // this.updateBar(this.bars.hunger, stats.hunger, stats.maxHunger);
        // this.updateBar(this.bars.thirst, stats.thirst, stats.maxThirst);
        
        // Update Hotbar Selection & Content
        const slots = this.hotbar.children;
        for(let i=0; i<slots.length; i++) {
            const slot = slots[i];
            const item = this.player.inventory[i];
            
            // Selection
            if (i === this.player.selectedSlot) {
                slot.classList.add('active');
            } else {
                slot.classList.remove('active');
            }

            // Content
            // Clear old content except the key number (which I didn't give a class, oops. In initHotbar it is span.slot-count)
            // Let's just rebuild the innerHTML if it changed, or simpler:
            // Just set the text.
            
            let content = `<span class="slot-key">${i+1}</span>`;
            if (item) {
                content += `<div class="item-icon ${item.type}"></div>`;
                content += `<span class="item-count">${item.count}</span>`;
            }
            
            if (slot.innerHTML !== content) {
                slot.innerHTML = content;
            }
        }
    }

    updateBar(element, current, max) {
        const pct = Math.max(0, Math.min(100, (current / max) * 100));
        element.style.transform = `scaleX(${pct/100})`;
    }

    render() {
        // Any canvas-based UI rendering if needed
    }
}
