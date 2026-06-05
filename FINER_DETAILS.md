# 📝 XCom Fantasy: Finer Details & Refinement TODO

This file tracks improvements and bugs identified during development, categorized by urgency.

## 🔴 Urgent (Critical Path)
- [ ] **Move into fog of war:** Unexplored tiles are currently not rendered, making them unclickable. Need to render "Hidden" tiles (e.g., as dark empty frames) so they can be selected for scouting moves.

## 🟡 Pretty Urgent (Tactical Depth & Scale)
- [ ] **Squad Control (2+ Units):** Implement logic to allow player to cycle between and control multiple units in a single encounter.
- [ ] **Character Selection:** UI to choose your class (Fighter, Mage, Assassin, Enchanter) before spawning.
- [ ] **Main Menu:** A starting screen to manage the game flow.
- [ ] **Mobile Testing:** Document process for trying it on a phone, and 'saving' / 'installing' it to your local device


## 🟢 Not Urgent (Future Polish)
- [ ] **Reactive Actions (Overwatch):** Spend remaining TUs to act during the enemy's turn.
- [ ] **Cover Concept:** Dynamic defense bonuses based on adjacent obstacles.
- [ ] **Destructible Terrain:** Skills/items that can destroy 'obstacle' tiles.
- [ ] **Free Actions:** Non-TU actions like changing unit facing (if mechanics require).
- [ ] **Bigger and better maps:** Maps needs to become more complex and bigger, because if you control 2+ characters the maps needs to be bigger
    - [ ] **Obstacle types:** More obstacles, trees? 'Thin' walls (both sides can be moved to but blocks movement)
    - [ ] **Multiple Levels:** XCom has the concept of height advantage, this will make things a lot more complex but could make the game a lot more in depth
- [ ] **Item Inventory/Equipment:** Be able to improve items / equip them. Will need UI.
- [ ] **Multi-Level Maps:** Support for 2-story buildings/verticality.
- [ ] **Icons:** Icons for abilities, and other UI elements.
- [ ] **Implement other classes:** Implement the Assasin and the Enchanter.
- [ ] **Mage Elemental Combos:** 
    - [ ] **Vaporize:** Fire + Ice = Explosion.
    - [ ] **Freeze:** 2x Chill = Stun.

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
