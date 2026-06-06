# 📝 Aapep's Arena: Finer Details & Refinement TODO

This file tracks improvements and bugs identified during development, categorized by urgency.

## 🔴 Urgent (Critical Path)
- [ ] **Squad Control (2+ Units):** Implement logic to allow player to cycle between and control multiple units in a single encounter.
- [ ] **Character Selection:** UI to choose your class (Fighter, Mage, Assassin, Enchanter) before spawning.
- [ ] **Main Menu:** A starting screen to manage the game flow.

## 🟡 Pretty Urgent (Tactical Depth & Scale)
- [ ] **Mobile Testing:** Document process for trying it on a phone, and 'saving' / 'installing' it to your local device.
- [ ] **Generally better AI**: AI is not clever at all and needs better positioning/ability usage.
- [ ] **Mage Elemental Combos:** 
    - [ ] **Vaporize:** Fire + Ice = Explosion.
    - [ ] **Freeze:** 2x Chill = Stun.

## 🟢 Not Urgent (Future Polish)
- [ ] **Reactive Actions (Overwatch):** Spend remaining TUs to act during the enemy's turn.
- [ ] **Cover Concept:** Dynamic defense bonuses based on adjacent obstacles.
- [ ] **Destructible Terrain:** Skills/items that can destroy 'obstacle' tiles.
- [ ] **Free Actions:** Non-TU actions like changing unit facing (if mechanics require).
- [ ] **Bigger and better maps:** Maps needs to become more complex and bigger.
    - [ ] **Obstacle types:** More obstacles, trees? 'Thin' walls.
    - [ ] **Multiple Levels:** Height advantage and verticality.
- [ ] **Item Inventory/Equipment:** Be able to improve items / equip them.
- [ ] **Icons:** Icons for abilities, and other UI elements.
- [ ] **Implement other classes:** Implement the Assassin and the Enchanter kits.
- [ ] **Other enemies**: More variety of enemy types and behaviors.
- [ ] **Particle effects and bolts:** Visual feedback for ranged attacks and spells.

## 🐞 Completed / Fixed
- [x] **AI Ignoring Level Requirements:** Fixed in `enemy_ai.ts`.
- [x] **3D Grid Interaction:** Thinner tiles and Z-depth adjustment for better click detection.
- [x] **Explicit Move/Target Selection:** Implemented `ActionMode` state machine.
- [x] **2+ Time Unit (TU) System:** Added action economy and visual tracking pips.
- [x] **Line of Sight (LoS):** Ranged skills are now blocked by obstacle tiles.
- [x] **Spawn Obstruction Fix:** Spawn points are now marked as "Safe Zones" during map generation.
- [x] **Sprint Movement Bonus:** Spending 2 TUs on a single move grants +1 extra range.
- [x] **Unit Facing Indicators:** Added crystalline pointers and rotation logic.
- [x] **Victory Condition Priority:** Fixed logic to ensure player victory is detected immediately.
- [x] **Move into Fog of War:** Rendered "Hidden" tiles as pickable meshes to allow scouting.
- [x] **Incremental Movement:** Units walk tile-by-tile with real-time vision updates.
- [x] **Scouting Interruption:** Units stop automatically if they reveal a hidden obstacle/enemy in their path.
- [x] **Euclidean Movement Costs:** Diagonals correctly cost ~1.41 TUs.
- [x] **Path Planning Visuals:** Added real-time route trails and scouting clouds.
- [x] **Anti-Exploit Selection:** Floating wireframe prevents "scoping" hidden terrain types.
