import * as THREE from 'three';

export class Mob {
    constructor(world, x, y, z, type) {
        this.world = world;
        this.type = type;
        this.position = new THREE.Vector3(x, y, z);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.rotation = 0;
        
        // AI State
        this.state = 'idle'; // idle, wander
        this.stateTimer = 0;
        this.moveSpeed = 2.0;
        
        this.mesh = this.createMesh(type);
        this.mesh.position.copy(this.position);
        this.world.scene.add(this.mesh);
        
        // Physics
        this.width = 0.8;
        this.height = 0.8;
        this.depth = 0.8;
    }
    
    createMesh(type) {
        const group = new THREE.Group();
        
        let color = 0xFFFFFF;
        let scale = 1;
        
        if (type === 'pig') {
            color = 0xF06292; // Pink
            scale = 0.8;
        } else if (type === 'cow') {
            color = 0x5D4037; // Brown
            scale = 1.0;
        } else if (type === 'sheep') {
            color = 0xE0E0E0; // White
            scale = 0.9;
        } else if (type === 'chicken') {
            color = 0xFFFFFF;
            scale = 0.5;
        }
        
        // Body
        const bodyGeo = new THREE.BoxGeometry(0.8 * scale, 0.6 * scale, 1.2 * scale);
        const bodyMat = new THREE.MeshStandardMaterial({ color: color });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.6 * scale;
        group.add(body);
        
        // Head
        const headGeo = new THREE.BoxGeometry(0.5 * scale, 0.5 * scale, 0.5 * scale);
        const head = new THREE.Mesh(headGeo, bodyMat);
        head.position.set(0, 1.0 * scale, 0.7 * scale);
        group.add(head);
        
        // Legs
        const legGeo = new THREE.BoxGeometry(0.2 * scale, 0.4 * scale, 0.2 * scale);
        const legPositions = [
            [-0.25, 0.2, 0.4],
            [0.25, 0.2, 0.4],
            [-0.25, 0.2, -0.4],
            [0.25, 0.2, -0.4]
        ];
        
        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(legGeo, bodyMat);
            leg.position.set(pos[0]*scale, pos[1]*scale, pos[2]*scale);
            group.add(leg);
        });
        
        return group;
    }
    
    update(dt) {
        // AI Logic
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
            this.pickNewState();
        }
        
        if (this.state === 'wander') {
            this.velocity.x = Math.sin(this.rotation) * this.moveSpeed;
            this.velocity.z = Math.cos(this.rotation) * this.moveSpeed;
        } else {
            this.velocity.x = 0;
            this.velocity.z = 0;
        }
        
        // Gravity
        this.velocity.y -= 30.0 * dt;
        
        // Apply Velocity
        this.position.x += this.velocity.x * dt;
        this.position.z += this.velocity.z * dt;
        this.position.y += this.velocity.y * dt;
        
        // Collision with World (Simple floor check)
        const tx = Math.round(this.position.x);
        const tz = Math.round(this.position.z);
        const ty = Math.round(this.position.y);
        
        // Check block below
        // We need to find the highest block at this x,z to stand on
        // Or just check collision
        
        // Simple ground clamping for now
        // Find ground height at this position
        // This is expensive if we query world every frame for every mob.
        // Let's just check the block we are in.
        
        const blockBelow = this.world.getTileAt(tx, tz, Math.floor(this.position.y));
        if (blockBelow && blockBelow.type !== 'water' && blockBelow.type !== 'air') {
            this.position.y = Math.floor(this.position.y) + 1;
            this.velocity.y = 0;
        } else {
             // Check one below
             const blockBelow2 = this.world.getTileAt(tx, tz, Math.floor(this.position.y) - 1);
             if (blockBelow2 && blockBelow2.type !== 'water' && blockBelow2.type !== 'air') {
                 this.position.y = Math.floor(this.position.y); // Landed
                 this.velocity.y = 0;
             }
        }
        
        // Update Mesh
        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.rotation;
    }
    
    pickNewState() {
        const r = Math.random();
        if (r < 0.5) {
            this.state = 'idle';
            this.stateTimer = 2 + Math.random() * 3;
        } else {
            this.state = 'wander';
            this.rotation = Math.random() * Math.PI * 2;
            this.stateTimer = 1 + Math.random() * 3;
        }
    }
}
