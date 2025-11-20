import * as THREE from 'three';
import { Mob } from './mobs.js';

export const TILE_SIZE = 1; // In Three.js, 1 unit = 1 block

// Simple Perlin-like noise
class SimpleNoise {
    constructor(seed = Math.random()) {
        this.seed = seed;
        this.perm = new Uint8Array(512);
        const p = new Uint8Array(256);
        for (let i = 0; i < 256; i++) p[i] = i;
        // Shuffle
        for (let i = 255; i > 0; i--) {
            const r = Math.floor((seed * (i + 1) * 123.45) % (i + 1));
            [p[i], p[r]] = [p[r], p[i]];
        }
        for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
    }

    fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    lerp(t, a, b) { return a + t * (b - a); }
    grad(hash, x, y, z) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }

    noise3d(x, y, z) {
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const Z = Math.floor(z) & 255;
        x -= Math.floor(x);
        y -= Math.floor(y);
        z -= Math.floor(z);
        const u = this.fade(x);
        const v = this.fade(y);
        const w = this.fade(z);
        const A = this.perm[X] + Y, AA = this.perm[A] + Z, AB = this.perm[A + 1] + Z;
        const B = this.perm[X + 1] + Y, BA = this.perm[B] + Z, BB = this.perm[B + 1] + Z;

        return this.lerp(w, this.lerp(v, this.lerp(u, this.grad(this.perm[AA], x, y, z),
            this.grad(this.perm[BA], x - 1, y, z)),
            this.lerp(u, this.grad(this.perm[AB], x, y - 1, z),
                this.grad(this.perm[BB], x - 1, y - 1, z))),
            this.lerp(v, this.lerp(u, this.grad(this.perm[AA + 1], x, y, z - 1),
                this.grad(this.perm[BA + 1], x - 1, y, z - 1)),
                this.lerp(u, this.grad(this.perm[AB + 1], x, y - 1, z - 1),
                    this.grad(this.perm[BB + 1], x - 1, y - 1, z - 1))));
    }
    
    noise2d(x, y) {
        return this.noise3d(x, y, 0);
    }
}

export class World {
    constructor(scene) {
        this.scene = scene;
        this.chunkSize = 16;
        this.chunks = new Map(); // Key: "x,y", Value: ChunkData
        this.seed = Math.random();
        this.noise = new SimpleNoise(this.seed);
        
        // Time system: 0 to 2400 (24 hours), starts at 8:00 (800)
        this.time = 800; 
        this.dayCount = 1;
        this.dayDuration = 300; // Seconds for a full day (5 minutes)
        
        this.mobs = [];
        
        this.materials = {};
        this.geometries = {
            block: new THREE.BoxGeometry(1, 1, 1)
        };
        
        this.generateTextures();
        
        // Create InstancedMeshes for each block type for performance
        this.instancedMeshes = {};
        this.instanceCount = 10000; // Max blocks per type
        this.dummy = new THREE.Object3D();
    }

    generateTextures() {
        this.textures = {};
        const size = 64;
        
        const createTexture = (type, colorBase, drawFn) => {
            const cvs = document.createElement('canvas');
            cvs.width = size;
            cvs.height = size;
            const ctx = cvs.getContext('2d');
            
            // Base
            ctx.fillStyle = colorBase;
            ctx.fillRect(0,0,size,size);
            
            // Noise/Pattern
            drawFn(ctx, size);
            
            // Enhanced Bevel for clear boundaries and 3D look
            ctx.lineWidth = 4;
            
            // Top & Left (Highlight)
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.lineTo(0, 0);
            ctx.lineTo(size, 0);
            ctx.stroke();
            
            // Bottom & Right (Shadow)
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.moveTo(size, 0);
            ctx.lineTo(size, size);
            ctx.lineTo(0, size);
            ctx.stroke();
            
            // Dark Outline for distinct separation
            ctx.strokeStyle = 'rgba(0,0,0,0.6)';
            ctx.lineWidth = 1;
            ctx.strokeRect(0.5, 0.5, size-1, size-1);
            
            const texture = new THREE.CanvasTexture(cvs);
            texture.magFilter = THREE.NearestFilter; // Pixel art look
            texture.minFilter = THREE.NearestFilter;
            
            this.textures[type] = texture;
            this.materials[type] = new THREE.MeshStandardMaterial({ map: texture });
        };

        // Cobblestone: Irregular stones
        createTexture('cobblestone', '#616161', (ctx, s) => {
            ctx.fillStyle = '#757575';
            for(let i=0; i<15; i++) {
                const w = 12 + Math.random()*12;
                const h = 8 + Math.random()*8;
                const x = Math.random()*(s-w);
                const y = Math.random()*(s-h);
                ctx.fillRect(x, y, w, h);
                // Stone highlight
                ctx.fillStyle = 'rgba(255,255,255,0.1)';
                ctx.fillRect(x, y, w, 2);
                ctx.fillRect(x, y, 2, h);
                ctx.fillStyle = '#757575';
            }
            // Mortar lines
            ctx.strokeStyle = '#424242';
            ctx.lineWidth = 2;
            for(let i=0; i<5; i++) {
                ctx.beginPath();
                ctx.moveTo(0, Math.random()*s);
                ctx.lineTo(s, Math.random()*s);
                ctx.stroke();
            }
        });

        // Stone Brick: Clean cut stone
        createTexture('stone_brick', '#757575', (ctx, s) => {
            const bh = s/4;
            ctx.fillStyle = '#9E9E9E'; // Lighter stone
            for(let y=0; y<s; y+=bh) {
                const offset = (y/bh)%2 === 0 ? 0 : s/2;
                for(let x=offset; x<s; x+=s/2) {
                    ctx.fillRect(x+1, y+1, s/2-2, bh-2);
                    // Inner bevel for brick
                    ctx.fillStyle = 'rgba(255,255,255,0.1)';
                    ctx.fillRect(x+1, y+1, s/2-2, 2);
                    ctx.fillStyle = '#9E9E9E';
                }
            }
            // Mortar
            ctx.fillStyle = '#424242';
            for(let y=0; y<s; y+=bh) ctx.fillRect(0, y, s, 1);
        });

        // Gravel: Noisy texture
        createTexture('gravel', '#9E9E9E', (ctx, s) => {
            for(let i=0; i<200; i++) {
                const g = 100 + Math.random()*100;
                ctx.fillStyle = `rgb(${g},${g},${g})`;
                ctx.fillRect(Math.random()*s, Math.random()*s, 3, 3);
            }
        });

        // Leaves: Organic noise
        createTexture('leaves', '#2E7D32', (ctx, s) => {
            ctx.fillStyle = '#1B5E20';
            ctx.fillRect(0,0,s,s);
            for(let i=0; i<100; i++) {
                ctx.fillStyle = Math.random()>0.5 ? '#388E3C' : '#4CAF50';
                const size = 4 + Math.random()*4;
                ctx.fillRect(Math.random()*s, Math.random()*s, size, size);
            }
        });

        // Log: Vertical stripes (Bark) with more noise
        createTexture('log', '#5D4037', (ctx, s) => {
            ctx.fillStyle = '#4E342E';
            for(let i=0; i<s; i+=4) {
                const w = 2 + Math.random()*3;
                ctx.fillRect(i + Math.random()*2, 0, w, s);
            }
            // Knots
            ctx.fillStyle = '#3E2723';
            for(let i=0; i<3; i++) {
                const x = Math.random()*s;
                const y = Math.random()*s;
                ctx.beginPath();
                ctx.arc(x, y, 3 + Math.random()*2, 0, Math.PI*2);
                ctx.fill();
            }
        });

        // Rock: Noise with shading
        createTexture('rock', '#9E9E9E', (ctx, s) => {
            for(let i=0; i<100; i++) {
                const shade = Math.random() > 0.5 ? '#757575' : '#BDBDBD';
                ctx.fillStyle = shade;
                const size = 4 + Math.random()*6;
                ctx.fillRect(Math.random()*s, Math.random()*s, size, size);
            }
            // Cracks
            ctx.strokeStyle = '#616161';
            ctx.lineWidth = 1;
            for(let i=0; i<5; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random()*s, Math.random()*s);
                ctx.lineTo(Math.random()*s, Math.random()*s);
                ctx.stroke();
            }
        });

        // Brick: Brick pattern with texture
        createTexture('brick', '#757575', (ctx, s) => {
            const bh = s/4;
            for(let y=0; y<s; y+=bh) {
                // Mortar
                ctx.fillStyle = '#9E9E9E';
                ctx.fillRect(0, y, s, 2); 
                
                const offset = (y/bh)%2 === 0 ? 0 : s/2;
                for(let x=offset; x<s; x+=s/2) {
                    // Brick body
                    ctx.fillStyle = '#616161';
                    ctx.fillRect(x+1, y+1, s/2-2, bh-2);
                    
                    // Brick noise
                    ctx.fillStyle = '#555';
                    for(let k=0; k<10; k++) ctx.fillRect(x+Math.random()*(s/2), y+Math.random()*bh, 2, 2);

                    // Vertical mortar
                    ctx.fillStyle = '#9E9E9E';
                    ctx.fillRect(x, y, 2, bh); 
                }
            }
        });

        // Plank: Wood grain
        createTexture('plank', '#A1887F', (ctx, s) => {
            ctx.fillStyle = '#8D6E63';
            for(let i=0; i<s; i+=16) {
                ctx.fillRect(0, i, s, 1); // Plank separator
                
                // Grain
                for(let j=0; j<20; j++) {
                    ctx.fillStyle = Math.random()>0.5 ? '#6D4C41' : '#BCAAA4';
                    ctx.fillRect(Math.random()*s, i + Math.random()*16, 4, 1);
                }
                
                // Nail holes
                ctx.fillStyle = '#3E2723';
                ctx.fillRect(4, i+4, 2, 2);
                ctx.fillRect(s-6, i+4, 2, 2);
            }
        });

        // Grass/Dirt (Side view) with more detail
        createTexture('grass', '#795548', (ctx, s) => {
            // Dirt noise
            for(let i=0; i<100; i++) {
                ctx.fillStyle = Math.random()>0.5 ? '#5D4037' : '#8D6E63';
                ctx.fillRect(Math.random()*s, Math.random()*s, 2, 2);
            }
            // Grass top hanging down
            ctx.fillStyle = '#4CAF50';
            ctx.fillRect(0, 0, s, 12);
            for(let i=0; i<s; i+=2) {
                const h = Math.random()*8;
                ctx.fillRect(i, 12, 2, h);
            }
            // Grass noise on top
            ctx.fillStyle = '#81C784';
            for(let i=0; i<20; i++) ctx.fillRect(Math.random()*s, Math.random()*10, 2, 2);
        });
        
        // Sand with waves
        createTexture('sand', '#F4A460', (ctx, s) => {
            ctx.fillStyle = '#E0C097'; // Lighter sand
            for(let i=0; i<s; i+=8) {
                for(let j=0; j<s; j+=8) {
                    if ((i+j)%16 === 0) ctx.fillRect(i, j, 8, 8);
                }
            }
            // Noise
            ctx.fillStyle = '#D2691E';
            for(let i=0; i<50; i++) ctx.fillRect(Math.random()*s, Math.random()*s, 2, 2);
        });

        // Snow
        createTexture('snow', '#FFFFFF', (ctx, s) => {
            ctx.fillStyle = '#E3F2FD';
            ctx.fillRect(0,0,s,s);
            // Sparkles
            ctx.fillStyle = '#FFF';
            for(let i=0; i<40; i++) {
                const x = Math.random()*s;
                const y = Math.random()*s;
                ctx.fillRect(x, y, 2, 2);
                if(Math.random()>0.8) {
                    ctx.globalAlpha = 0.5;
                    ctx.fillRect(x-1, y, 4, 2);
                    ctx.fillRect(x, y-1, 2, 4);
                    ctx.globalAlpha = 1.0;
                }
            }
        });

        // Cactus
        createTexture('cactus', '#2E7D32', (ctx, s) => {
            ctx.fillStyle = '#1B5E20';
            for(let i=4; i<s; i+=8) ctx.fillRect(i, 0, 4, s); // Thicker Ribs
            // Spikes
            ctx.fillStyle = '#F1F8E9';
            for(let i=0; i<30; i++) {
                const x = Math.random()*s;
                const y = Math.random()*s;
                ctx.fillRect(x, y, 3, 1);
                ctx.fillRect(x+1, y-1, 1, 3);
            }
        });
        
        // Ores
        createTexture('iron_ore', '#9E9E9E', (ctx, s) => {
            // Rock base
            ctx.fillStyle = '#757575'; 
            for(let i=0; i<50; i++) ctx.fillRect(Math.random()*s, Math.random()*s, 4, 4);
            
            // Iron veins
            ctx.fillStyle = '#D7CCC8'; 
            for(let i=0; i<8; i++) {
                const x = Math.random()*s;
                const y = Math.random()*s;
                ctx.beginPath();
                ctx.arc(x, y, 4 + Math.random()*4, 0, Math.PI*2);
                ctx.fill();
            }
        });
        
        createTexture('gold_ore', '#9E9E9E', (ctx, s) => {
            // Rock base
            ctx.fillStyle = '#757575'; 
            for(let i=0; i<50; i++) ctx.fillRect(Math.random()*s, Math.random()*s, 4, 4);
            
            // Gold veins
            ctx.fillStyle = '#FFD54F'; 
            for(let i=0; i<8; i++) {
                const x = Math.random()*s;
                const y = Math.random()*s;
                ctx.beginPath();
                ctx.arc(x, y, 3 + Math.random()*3, 0, Math.PI*2);
                ctx.fill();
                // Shine
                ctx.fillStyle = '#FFF';
                ctx.fillRect(x, y, 2, 2);
                ctx.fillStyle = '#FFD54F'; 
            }
        });
        
        // Glass
        createTexture('glass', '#E1F5FE', (ctx, s) => {
            ctx.fillStyle = 'rgba(129, 212, 250, 0.3)';
            ctx.fillRect(0,0,s,s);
            
            // Streaks
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(10, s-10);
            ctx.lineTo(20, s-20);
            ctx.moveTo(s-20, 20);
            ctx.lineTo(s-10, 10);
            ctx.stroke();
            
            // Frame
            ctx.strokeStyle = '#0288D1';
            ctx.lineWidth = 2;
            ctx.strokeRect(0,0,s,s); 
        });
        
        // Ice
        createTexture('ice', '#B3E5FC', (ctx, s) => {
             ctx.fillStyle = '#81D4FA';
             for(let i=0; i<s; i+=10) ctx.fillRect(i, 0, 5, s); // Subtle stripes
             
             ctx.strokeStyle = 'rgba(255,255,255,0.8)';
             ctx.lineWidth = 1;
             for(let i=0; i<15; i++) {
                 ctx.beginPath();
                 ctx.moveTo(Math.random()*s, Math.random()*s);
                 ctx.lineTo(Math.random()*s, Math.random()*s);
                 ctx.stroke();
             }
        });
        
        // Water
        createTexture('water', '#2196F3', (ctx, s) => {
            ctx.fillStyle = '#1976D2';
            ctx.fillRect(0,0,s,s);
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            for(let i=0; i<20; i++) {
                const w = 4 + Math.random()*10;
                ctx.fillRect(Math.random()*s, Math.random()*s, w, 2);
            }
        });

        // Dirt
        createTexture('dirt', '#795548', (ctx, s) => {
            ctx.fillStyle = '#5D4037';
            for(let i=0; i<60; i++) ctx.fillRect(Math.random()*s, Math.random()*s, 4, 4);
            ctx.fillStyle = '#3E2723';
            for(let i=0; i<30; i++) ctx.fillRect(Math.random()*s, Math.random()*s, 2, 2);
        });
    }

    // Pseudo-random noise function for biomes
    getNoise(x, y) {
        const val = Math.sin(x * 12.9898 + y * 78.233 + this.seed) * 43758.5453;
        return val - Math.floor(val);
    }

    getBiome(cx, cy) {
        // Use larger scale noise for biomes
        const noise = this.noise.noise2d(cx * 0.05, cy * 0.05);
        
        if (noise > 0.5) return 'desert';
        if (noise < -0.5) return 'snow';
        return 'forest';
    }

    generate() {
        console.log("Generating world...");
        // Initial generation around 0,0
        for(let x = -2; x <= 2; x++) {
            for(let y = -2; y <= 2; y++) {
                this.generateChunk(x, y);
            }
        }
    }

    generateChunk(cx, cy) {
        const key = `${cx},${cy}`;
        if (this.chunks.has(key)) return;

        const chunk = {
            x: cx,
            y: cy,
            tiles: [],
            meshGroup: new THREE.Group()
        };
        
        chunk.meshGroup.position.set(cx * this.chunkSize, 0, cy * this.chunkSize);
        this.scene.add(chunk.meshGroup);

        const biome = this.getBiome(cx, cy);

        for (let i = 0; i < this.chunkSize; i++) {
            for (let j = 0; j < this.chunkSize; j++) {
                const globalX = cx * this.chunkSize + i;
                const globalY = cy * this.chunkSize + j;
                
                // Terrain Height
                // Base noise
                let h = this.noise.noise2d(globalX * 0.02, globalY * 0.02) * 10;
                // Detail noise
                h += this.noise.noise2d(globalX * 0.1, globalY * 0.1) * 2;
                // Mountains
                const mountainNoise = this.noise.noise2d(globalX * 0.005, globalY * 0.005);
                if (mountainNoise > 0.5) {
                    h += (mountainNoise - 0.5) * 40;
                }
                
                const height = Math.floor(h);
                const waterLevel = -2;
                
                // Determine surface type
                let surfaceType = 'grass';
                let subType = 'dirt';
                
                if (biome === 'desert') {
                    surfaceType = 'sand';
                    subType = 'sand';
                } else if (biome === 'snow') {
                    surfaceType = 'snow';
                    subType = 'dirt';
                }
                
                // Fill column
                // Optimize: Only draw top block and water surface, and maybe caves
                // For now, draw top 3 layers to allow mining
                
                const minDraw = Math.min(height, waterLevel) - 3;
                
                for (let y = height; y >= minDraw; y--) {
                    let type = subType;
                    if (y === height) type = surfaceType;
                    if (y < height - 3) type = 'stone_brick'; // Bedrock/Stone
                    
                    // Caves (3D Noise)
                    const caveNoise = this.noise.noise3d(globalX * 0.05, y * 0.05, globalY * 0.05);
                    if (caveNoise > 0.4) continue; // Hole
                    
                    this.addBlockToChunk(chunk, i, y, j, type);
                }
                
                // Water
                if (height < waterLevel) {
                    for (let y = height + 1; y <= waterLevel; y++) {
                        this.addBlockToChunk(chunk, i, y, j, 'water');
                    }
                }
                
                // Features (Trees, etc) - Only on surface if not water
                if (height >= waterLevel) {
                    const rand = Math.random();
                    if (biome === 'forest' && rand > 0.98) {
                        this.generateTree(chunk, i, height + 1, j);
                    } else if (biome === 'desert' && rand > 0.99) {
                        this.generateCactus(chunk, i, height + 1, j);
                    }
                    
                    // Animals
                    if (rand > 0.995) {
                        const r = Math.random();
                        let mobType = 'pig';
                        if (r > 0.75) mobType = 'cow';
                        else if (r > 0.5) mobType = 'sheep';
                        else if (r > 0.25) mobType = 'chicken';
                        
                        // Spawn mob
                        // Global pos
                        const mx = globalX;
                        const mz = globalY;
                        const my = height + 1;
                        const mob = new Mob(this, mx, my, mz, mobType);
                        this.mobs.push(mob);
                    }
                }
            }
        }
        this.chunks.set(key, chunk);
    }
    
    addBlockToChunk(chunk, x, y, z, type) {
        // Check if block already exists at this location in this chunk
        // Optimization: Map lookup instead of array find?
        // For now, just push.
        
        const mesh = new THREE.Mesh(this.geometries.block, this.materials[type]);
        mesh.position.set(x, y, z);
        chunk.meshGroup.add(mesh);
        chunk.tiles.push({ x: x, y: z, z: y, type: type, mesh: mesh }); 
        // Note: In my previous fix I realized I mixed up y and z in storage vs position.
        // Let's stick to: mesh.position.set(x, y, z) where y is UP.
        // And tiles storage: x=x, y=z(depth), z=y(height) ?? 
        // The getTileAt uses: t.x === tx && t.y === ty && t.z === tileZ
        // where tx, ty are horizontal, tileZ is height.
        // So tiles should store: x: x, y: z(depth), z: y(height).
        // Corrected above: chunk.tiles.push({ x: x, y: z, z: y, ... })
    }
    
    generateTree(chunk, x, y, z) {
        const height = 4 + Math.floor(Math.random() * 2);
        // Trunk
        for(let h=0; h<height; h++) {
            this.addBlockToChunk(chunk, x, y+h, z, 'log');
        }
        // Leaves
        for(let lx=x-2; lx<=x+2; lx++) {
            for(let lz=z-2; lz<=z+2; lz++) {
                for(let ly=y+height-2; ly<=y+height+1; ly++) {
                    if (Math.abs(lx-x) + Math.abs(lz-z) + Math.abs(ly-(y+height)) < 4) {
                         // Check bounds if inside chunk? 
                         // For simplicity, only add if inside chunk 0-15
                         if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16) {
                             // Don't overwrite log
                             if (lx !== x || lz !== z || ly >= y+height) {
                                 this.addBlockToChunk(chunk, lx, ly, lz, 'leaves');
                             }
                         }
                    }
                }
            }
        }
    }
    
    generateCactus(chunk, x, y, z) {
        const height = 3 + Math.floor(Math.random() * 2);
        for(let h=0; h<height; h++) {
            this.addBlockToChunk(chunk, x, y+h, z, 'cactus');
        }
    }

    getTileAt(tileX, tileY, tileZ) {
        const { chunkKey, tx, ty } = this.getChunkPos(tileX, tileY);
        const chunk = this.chunks.get(chunkKey);
        if (!chunk) return null;
        return chunk.tiles.find(t => t.x === tx && t.y === ty && t.z === tileZ);
    }

    setTileAt(tileX, tileY, tileZ, type) {
        const { chunkKey, tx, ty } = this.getChunkPos(tileX, tileY);
        let chunk = this.chunks.get(chunkKey);
        if (!chunk) return;

        // Remove existing if any
        const existingIndex = chunk.tiles.findIndex(t => t.x === tx && t.y === ty && t.z === tileZ);
        if (existingIndex >= 0) {
            const t = chunk.tiles[existingIndex];
            chunk.meshGroup.remove(t.mesh);
            chunk.tiles.splice(existingIndex, 1);
        }

        if (type !== 'air') {
            const mesh = new THREE.Mesh(this.geometries.block, this.materials[type]);
            mesh.position.set(tx, tileZ, ty);
            chunk.meshGroup.add(mesh);
            chunk.tiles.push({ x: tx, y: ty, z: tileZ, type: type, mesh: mesh });
        }
    }

    getChunkPos(tileX, tileY) {
        const cx = Math.floor(tileX / this.chunkSize);
        const cy = Math.floor(tileY / this.chunkSize);
        
        let tx = tileX % this.chunkSize;
        let ty = tileY % this.chunkSize;

        if (tx < 0) tx += this.chunkSize;
        if (ty < 0) ty += this.chunkSize;

        return { chunkKey: `${cx},${cy}`, tx, ty };
    }

    update(dt, player) {
        // Time progression
        this.time += (2400 / this.dayDuration) * dt;
        if (this.time >= 2400) {
            this.time = 0;
            this.dayCount++;
        }
        
        // Update Mobs
        this.mobs.forEach(mob => mob.update(dt));

        if (!player) return;
        
        // Generate chunks around player
        const pX = Math.floor(player.camera.position.x);
        const pZ = Math.floor(player.camera.position.z);
        
        const { chunkKey } = this.getChunkPos(pX, pZ);
        const [cx, cy] = chunkKey.split(',').map(Number);
        
        const radius = 1; 
        for(let x = cx - radius; x <= cx + radius; x++) {
            for(let y = cy - radius; y <= cy + radius; y++) {
                if (!this.chunks.has(`${x},${y}`)) {
                    this.generateChunk(x, y);
                }
            }
        }
    }

    render(ctx, player) {
        // Raycasting Engine
        const w = ctx.canvas.width;
        const h = ctx.canvas.height;
        
        // Draw Ceiling (Sky) and Floor
        // Sky Gradient
        const horizon = h / 2 + player.pitch;
        
        const skyGradient = ctx.createLinearGradient(0, 0, 0, h);
        if (this.time >= 2000 || this.time < 400) {
            skyGradient.addColorStop(0, '#000011');
            skyGradient.addColorStop(1, '#000033');
        } else {
            skyGradient.addColorStop(0, '#4FC3F7');
            skyGradient.addColorStop(1, '#E1F5FE');
        }
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, w, h); // Fill all, then cover floor
        
        // Floor Gradient
        const floorGradient = ctx.createLinearGradient(0, 0, 0, h);
        floorGradient.addColorStop(0, '#3E2723'); // Darker at horizon
        floorGradient.addColorStop(1, '#5D4037'); // Lighter near player
        ctx.fillStyle = floorGradient;
        // Floor starts at horizon
        if (horizon < h) {
            ctx.fillRect(0, horizon, w, h - horizon);
        }

        // Raycasting
        // Player pos in TILE coordinates
        const posX = player.x / TILE_SIZE;
        const posY = player.y / TILE_SIZE;
        const dirX = Math.cos(player.angle);
        const dirY = Math.sin(player.angle);
        const planeX = -dirY * 0.66; // FOV
        const planeY = dirX * 0.66;

        for (let x = 0; x < w; x+=2) { // Optimization: cast every 2nd pixel
            const cameraX = 2 * x / w - 1;
            const rayDirX = dirX + planeX * cameraX;
            const rayDirY = dirY + planeY * cameraX;

            let mapX = Math.floor(posX);
            let mapY = Math.floor(posY);

            let sideDistX, sideDistY;
            
            const deltaDistX = Math.abs(1 / rayDirX);
            const deltaDistY = Math.abs(1 / rayDirY);
            let perpWallDist;

            let stepX, stepY;
            let hit = 0;
            let side; // 0 for NS, 1 for EW
            let tileType = null;

            if (rayDirX < 0) {
                stepX = -1;
                sideDistX = (posX - mapX) * deltaDistX;
            } else {
                stepX = 1;
                sideDistX = (mapX + 1.0 - posX) * deltaDistX;
            }
            if (rayDirY < 0) {
                stepY = -1;
                sideDistY = (posY - mapY) * deltaDistY;
            } else {
                stepY = 1;
                sideDistY = (mapY + 1.0 - posY) * deltaDistY;
            }

            // DDA
            let dist = 0;
            while (hit === 0 && dist < 20) { // Max render distance 20 tiles
                if (sideDistX < sideDistY) {
                    sideDistX += deltaDistX;
                    mapX += stepX;
                    side = 0;
                } else {
                    sideDistY += deltaDistY;
                    mapY += stepY;
                    side = 1;
                }
                
                const t = this.getTileAt(mapX, mapY);
                if (t && t.type !== 'grass' && t.type !== 'sand' && t.type !== 'snow' && t.type !== 'water' && t.type !== 'ice' && t.type !== 'dirt' && t.type !== 'gravel') {
                    // It's a wall (tree, rock, cactus)
                    hit = 1;
                    tileType = t.type;
                }
                dist++;
            }

            if (hit) {
                if (side === 0) perpWallDist = (mapX - posX + (1 - stepX) / 2) / rayDirX;
                else           perpWallDist = (mapY - posY + (1 - stepY) / 2) / rayDirY;

                const lineHeight = Math.floor(h / perpWallDist);
                
                // Calculate vertical offset based on pitch and jump (z)
                // player.z is in pixels roughly. 
                // We need to scale z effect by distance.
                // Standard view is z=0.
                // If z > 0 (jump up), walls move DOWN.
                const zOffset = Math.floor(player.z / perpWallDist);
                
                let drawStart = -lineHeight / 2 + horizon + zOffset;
                // if (drawStart < 0) drawStart = 0; // Allow drawing off screen for pitch
                let drawEnd = lineHeight / 2 + horizon + zOffset;
                // if (drawEnd >= h) drawEnd = h - 1;

                // Texture Mapping
                let wallX; 
                if (side == 0) wallX = posY + perpWallDist * rayDirY;
                else           wallX = posX + perpWallDist * rayDirX;
                wallX -= Math.floor(wallX);

                let texX = Math.floor(wallX * 64);
                if(side == 0 && rayDirX > 0) texX = 64 - texX - 1;
                if(side == 1 && rayDirY < 0) texX = 64 - texX - 1;

                const texture = this.textures[tileType] || this.textures['rock'];
                
                // Draw slice
                // Optimization: Only draw if visible height > 0
                if (drawEnd > 0 && drawStart < h) {
                    // Clip to screen
                    const dStart = Math.max(0, drawStart);
                    const dEnd = Math.min(h, drawEnd);
                    const dHeight = dEnd - dStart;
                    
                    // Texture coordinate mapping
                    // We need to map the visible slice to the texture
                    // Full wall height is (drawEnd - drawStart) (unclipped)
                    // We need to find the offset in texture for dStart
                    
                    const fullHeight = drawEnd - drawStart;
                    const texOffsetY = (dStart - drawStart) / fullHeight * 64;
                    const texHeight = dHeight / fullHeight * 64;

                    ctx.drawImage(texture, texX, texOffsetY, 1, texHeight, x, dStart, 2, dHeight);
                    
                    // Shading (Side walls darker)
                    if (side === 1) {
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                        ctx.fillRect(x, dStart, 2, dHeight);
                    }
                    
                    // Distance Fog
                    if (perpWallDist > 2) {
                        const fogAmount = Math.min(0.8, (perpWallDist - 2) / 15);
                        ctx.fillStyle = `rgba(0, 0, 0, ${fogAmount})`;
                        ctx.fillRect(x, dStart, 2, dHeight);
                    }
                }
            }
        }

        // Day/Night Cycle Overlay
        this.renderDayNightCycle(ctx);
    }

    getTileAt(tileX, tileY) {
        const { chunkKey, tx, ty } = this.getChunkPos(tileX, tileY);
        const chunk = this.chunks.get(chunkKey);
        if (!chunk) return null;
        return chunk.tiles.find(t => t.x === tx && t.y === ty);
    }

    getChunkPos(tileX, tileY) {
        const cx = Math.floor(tileX / this.chunkSize);
        const cy = Math.floor(tileY / this.chunkSize);
        
        let tx = tileX % this.chunkSize;
        let ty = tileY % this.chunkSize;

        if (tx < 0) tx += this.chunkSize;
        if (ty < 0) ty += this.chunkSize;

        return { chunkKey: `${cx},${cy}`, tx, ty };
    }

    renderDayNightCycle(ctx) {
        let alpha = 0;
        // Night: 2000 - 400 (8pm to 4am)
        // Sunrise: 400 - 800
        // Day: 800 - 1600
        // Sunset: 1600 - 2000
        
        if (this.time >= 2000 || this.time < 400) {
            alpha = 0.7; // Night
        } else if (this.time >= 400 && this.time < 800) {
            // Sunrise (0.7 -> 0)
            alpha = 0.7 - ((this.time - 400) / 400) * 0.7;
        } else if (this.time >= 800 && this.time < 1600) {
            alpha = 0; // Day
        } else if (this.time >= 1600 && this.time < 2000) {
            // Sunset (0 -> 0.7)
            alpha = ((this.time - 1600) / 400) * 0.7;
        }

        if (alpha > 0) {
            ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        }
    }
}
