import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { TILE_SIZE } from './world.js';

export class Player {
    constructor(world, camera, domElement) {
        this.world = world;
        this.camera = camera;
        this.domElement = domElement;
        this.mode = 'survival';
        
        // Custom Mouse Control parameters
        this.isLocked = false;
        this.pitch = 0;
        this.yaw = 0;
        this.targetPitch = 0;
        this.targetYaw = 0;
        this.sensitivityX = 0.002;
        this.sensitivityY = 0.0008; // Reduced vertical sensitivity
        
        // Hand/Tool
        this.handGroup = new THREE.Group();
        this.camera.add(this.handGroup);
        
        // Simple arm
        const armGeo = new THREE.BoxGeometry(0.15, 0.15, 0.6);
        const armMat = new THREE.MeshStandardMaterial({ color: 0xE0AC69 }); // Skin tone
        this.handMesh = new THREE.Mesh(armGeo, armMat);
        this.handMesh.position.set(0.3, -0.25, -0.4);
        this.handMesh.rotation.x = -0.2;
        this.handMesh.rotation.y = -0.1;
        this.handGroup.add(this.handMesh);
        
        // Animation state
        this.isSwinging = false;
        this.swingTime = 0;
        this.swingDuration = 0.2; // seconds
        
        // Stats
        this.stats = {
            health: 100,
            maxHealth: 100,
            // Hunger/Thirst removed
            temp: 37, // Celsius
        };

        // Inventory
        this.inventory = new Array(9).fill(null); // Hotbar
        // Starter items for testing
        this.inventory[0] = { type: 'plank', count: 64 };
        this.inventory[1] = { type: 'brick', count: 64 };
        this.inventory[2] = { type: 'glass', count: 64 };
        this.inventory[3] = { type: 'cobblestone', count: 64 };
        this.inventory[4] = { type: 'stone_brick', count: 64 };
        this.inventory[5] = { type: 'leaves', count: 64 };
        this.inventory[6] = { type: 'gravel', count: 64 };
        this.inventory[7] = { type: 'log', count: 64 };
        
        this.selectedSlot = 0;

        // Physics
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.canJump = false;
        
        // Input State
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isCrouching = false;
        
        this.setupInputs();
        
        // Initialize orientation from camera to prevent snapping
        const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
        this.pitch = euler.x;
        this.yaw = euler.y;
        this.targetPitch = this.pitch;
        this.targetYaw = this.yaw;
    }

    setupInputs() {
        const onKeyDown = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = true; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = true; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = true; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = true; break;
                case 'Space': if (this.canJump) this.velocity.y += 15; this.canJump = false; break;
                case 'ControlLeft': 
                case 'KeyC': this.isCrouching = true; break;
            }
            
            // Hotbar
            if (event.code.startsWith('Digit')) {
                const num = parseInt(event.code.replace('Digit', ''));
                if (num >= 1 && num <= 9) this.selectedSlot = num - 1;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = false; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = false; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = false; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = false; break;
                case 'ControlLeft': 
                case 'KeyC': this.isCrouching = false; break;
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        
        // Pointer Lock & Mouse Move
        document.addEventListener('click', () => {
            if (!this.isLocked) {
                document.body.requestPointerLock();
            }
        });
        
        document.addEventListener('pointerlockchange', () => {
            this.isLocked = (document.pointerLockElement === document.body);
        });

        document.addEventListener('mousemove', (event) => {
            if (this.isLocked) {
                this.targetYaw -= event.movementX * this.sensitivityX;
                // Disable pitch (looking up/down) - keep view horizontal
                this.targetPitch = 0;
            }
        });
        
        // Mouse Click for Mining/Placing
        document.addEventListener('mousedown', (e) => {
            if (this.isLocked) {
                this.swingHand();
                if (e.button === 0) this.mine();
                if (e.button === 2) this.place();
            }
        });
    }

    swingHand() {
        if (this.isSwinging) return;
        this.isSwinging = true;
        this.swingTime = 0;
    }

    setMode(mode) {
        this.mode = mode;
        if (mode === 'creative') {
            this.stats.health = Infinity;
            this.stats.hunger = Infinity;
        }
    }
    
    getRaycaster() {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        raycaster.far = 5; // Reach distance
        return raycaster;
    }
    
    mine() {
        const raycaster = this.getRaycaster();
        // Get all meshes from chunks
        const meshes = [];
        this.world.chunks.forEach(chunk => meshes.push(chunk.meshGroup));
        
        const intersects = raycaster.intersectObjects(meshes, true);
        if (intersects.length > 0) {
            const hit = intersects[0];
            const obj = hit.object;
            
            // Calculate exact world position from scene graph
            // obj.position is local to chunk
            // obj.parent.position is chunk position
            const pos = new THREE.Vector3().copy(obj.position).add(obj.parent.position);
            
            const tx = Math.round(pos.x);
            const ty = Math.round(pos.y); // Height (Y)
            const tz = Math.round(pos.z);
            
            // world.setTileAt takes (x, z, y)
            const tile = this.world.getTileAt(tx, tz, ty);
            if (tile) {
                this.addItem(tile.type, 1);
                this.world.setTileAt(tx, tz, ty, 'air');
            }
        }
    }
    
    place() {
        const item = this.inventory[this.selectedSlot];
        if (!item || item.count <= 0) return;
        
        const raycaster = this.getRaycaster();
        const meshes = [];
        this.world.chunks.forEach(chunk => meshes.push(chunk.meshGroup));
        
        const intersects = raycaster.intersectObjects(meshes, true);
        if (intersects.length > 0) {
            const hit = intersects[0];
            const obj = hit.object;
            
            // Block position
            const pos = new THREE.Vector3().copy(obj.position).add(obj.parent.position);
            
            // Normal (Object space = World space for non-rotated blocks)
            const normal = hit.face.normal;
            
            // Target position
            pos.add(normal);
            
            const tx = Math.round(pos.x);
            const ty = Math.round(pos.y); // Height
            const tz = Math.round(pos.z);
            
            // Check collision with player
            const playerPos = this.camera.position;
            if (playerPos.distanceTo(new THREE.Vector3(tx, ty, tz)) < 1.5) return;
            
            this.world.setTileAt(tx, tz, ty, item.type);
            this.consumeItem(this.selectedSlot);
        }
    }

    addItem(type, count) {
        // Try to stack
        for (let i = 0; i < this.inventory.length; i++) {
            if (this.inventory[i] && this.inventory[i].type === type) {
                this.inventory[i].count += count;
                return;
            }
        }
        // Find empty slot
        for (let i = 0; i < this.inventory.length; i++) {
            if (!this.inventory[i]) {
                this.inventory[i] = { type, count };
                return;
            }
        }
    }

    consumeItem(slotIndex) {
        if (this.inventory[slotIndex]) {
            this.inventory[slotIndex].count--;
            if (this.inventory[slotIndex].count <= 0) {
                this.inventory[slotIndex] = null;
            }
        }
    }

    update(dt) {
        // Smooth Camera Look
        const smoothFactor = 15.0 * dt;
        this.pitch += (this.targetPitch - this.pitch) * smoothFactor;
        this.yaw += (this.targetYaw - this.yaw) * smoothFactor;
        this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

        // Hand Animation
        if (this.isSwinging) {
            this.swingTime += dt;
            if (this.swingTime > this.swingDuration) {
                this.isSwinging = false;
                this.handMesh.rotation.x = -0.2; // Reset
                this.handMesh.position.z = -0.4;
            } else {
                // Simple swing curve
                const t = this.swingTime / this.swingDuration;
                const angle = Math.sin(t * Math.PI) * 1.5;
                this.handMesh.rotation.x = -0.2 - angle;
                this.handMesh.position.z = -0.4 - Math.sin(t * Math.PI) * 0.2;
            }
        }

        if (this.isLocked) {
            const delta = dt;

            this.velocity.x -= this.velocity.x * 10.0 * delta;
            this.velocity.z -= this.velocity.z * 10.0 * delta;
            this.velocity.y -= 30.0 * delta; // Gravity (9.8 * mass approx)

            this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
            this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
            this.direction.normalize();

            const speed = this.isCrouching ? 4.0 : 10.0; // Speed

            if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * speed * delta;
            if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * speed * delta;

            // Move Camera based on Yaw
            // We need to move relative to the camera's YAW only, not pitch.
            // this.camera.rotation.y is our yaw.
            
            const sin = Math.sin(this.yaw);
            const cos = Math.cos(this.yaw);
            
            // Forward/Backward
            if (this.moveForward || this.moveBackward) {
                const v = (this.moveForward ? 1 : -1) * speed * delta;
                this.camera.position.x -= sin * v;
                this.camera.position.z -= cos * v;
            }
            
            // Left/Right
            if (this.moveLeft || this.moveRight) {
                const v = (this.moveLeft ? 1 : -1) * speed * delta;
                this.camera.position.x -= cos * v;
                this.camera.position.z += sin * v;
            }
            
            this.camera.position.y += this.velocity.y * delta;

            // Floor Collision (Simple: Floor is at y=-0.5 for player standing on y=0 block?)
            // Our blocks are 1x1x1. Floor blocks are at y=-1. Top face is at y=-0.5.
            // Player height is ~1.8. Eyes at 1.6.
            // If player is on ground, camera.y should be ~1.6.
            
            // Simple ground check: if y < 1.6, snap to 1.6 and reset velocity
            // We need to check block below.
            
            // Raycast down
            const raycaster = new THREE.Raycaster(this.camera.position, new THREE.Vector3(0, -1, 0), 0, 2);
            const meshes = [];
            this.world.chunks.forEach(chunk => meshes.push(chunk.meshGroup));
            const intersects = raycaster.intersectObjects(meshes, true);
            
            if (intersects.length > 0) {
                const dist = intersects[0].distance;
                // Eye height
                const eyeHeight = this.isCrouching ? 1.2 : 1.6;
                
                if (dist < eyeHeight && this.velocity.y < 0) {
                    this.velocity.y = 0;
                    this.camera.position.y = intersects[0].point.y + eyeHeight;
                    this.canJump = true;
                }
            } else if (this.camera.position.y < -10) {
                // Fell out of world
                this.camera.position.set(0, 10, 0);
                this.velocity.set(0,0,0);
            }
        }
        
        // Stats update
        if (this.mode === 'survival') {
            this.stats.hunger -= 0.5 * dt;
            if (this.stats.hunger < 0) this.stats.hunger = 0;
        }
    }

    render(ctx) {
        // 2D UI Rendering (Hand, etc) is handled by game.js overlay canvas if needed
        // But we are using Three.js now.
        // We can render a simple hand using 2D context on top of 3D canvas?
        // Or just ignore hand for now.
    }
    
    // Stub for compatibility
    handleInput() {}
    handleMouse() {}
    handleMouseMove() {}
}
