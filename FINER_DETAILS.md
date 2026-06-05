# 📝 XCom Fantasy: Finer Details & Refinement TODO

This file tracks improvements and bugs identified during development, categorized by urgency.

## 🔴 Urgent (Critical Path)
- [ ] **Move into fog of war:** Unexplored tiles are currently not rendered, making them unclickable. Need to render "Hidden" tiles (e.g., as dark empty frames) so they can be selected for scouting moves.

## 🟡 Pretty Urgent (Tactical Depth & Scale)
- [ ] **Squad Control (2+ Units):** Implement logic to allow player to cycle between and control multiple units in a single encounter.
- [ ] **Character Selection:** UI to choose your class (Fighter, Mage, Assassin, Enchanter) before spawning.
- [ ] **Main Menu:** A starting screen to manage the game flow.
- [ ] **Mage Elemental Combos:** 
    - [ ] **Vaporize:** Fire + Ice = Explosion.
    - [ ] **Freeze:** 2x Chill = Stun.

## 🟢 Not Urgent (Future Polish)
- [ ] **Reactive Actions (Overwatch):** Spend remaining TUs to act during the enemy's turn.
- [ ] **Cover Concept:** Dynamic defense bonuses based on adjacent obstacles.
- [ ] **Destructible Terrain:** Skills/items that can destroy 'obstacle' tiles.
- [ ] **Free Actions:** Non-TU actions like changing unit facing (if mechanics require).
- [ ] **Multi-Level Maps:** Support for 2-story buildings/verticality.
- [ ] **Icons:** Icons for abilities, and other UI elements.

## 🐞 Completed / Fixed
- [x] **AI Ignoring Level Requirements:** Fixed in `enemy_ai.ts`.
- [x] **3D Grid Interaction:** Thinner tiles and Z-depth adjustment for better click detection.
- [x] **Explicit Move/Target Selection:** Implemented `ActionMode` state machine.
- [x] **2+ Time Unit (TU) System:** Added action economy and visual tracking pips.
- [x] **Line of Sight (LoS):** Ranged skills are now blocked by obstacle tiles.
- [x] **Spawn Obstruction Fix:** Spawn points are now marked as "Safe Zones" during map generation.
- [x] **Sprint Movement Bonus:** Spending 2 TUs on a single move grants +1 extra range.
- [x] **Unit Facing Indicators:** Added crystalline pointers and rotation logic.
- [x] **Victory Condition Priority:** Fixed logic to ensure player victory is detected immediately upon enemy death.
