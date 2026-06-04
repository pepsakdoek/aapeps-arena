# 📝 XCom Fantasy: Finer Details & Refinement TODO

This file tracks improvements and bugs identified during development, categorized by urgency.

## 🔴 Urgent (Critical Path)
- [ ] **Fighter Cannot Move:** Investigate why player clicks on tiles fail to trigger movement. Theory: it might want a 'touch' and test are on a mouse 'clicking'? Move should have a button

- [ ] **2+ Time Unit (TU) System:** Implement an action economy that allows multiple actions (e.g., Move + Attack) per turn.
- [ ] **Explicit Move/Target Selection:** Differentiate between clicking a tile to move and clicking a tile to target a skill.

## 🟡 Pretty Urgent (Tactical Depth)
- [ ] **Line of Sight (LoS):** Ranged skills should be blocked by 'obstacle' tiles.
- [ ] **Spawn first:** Enemy sometimes spawn 'inside' an obstruction.

## 🟢 Not Urgent (Future Polish)
- [ ] **Reactive Actions (Overwatch):** Spend remaining TUs to act during the enemy's turn.
- [ ] **Cover Concept:** Dynamic defense bonuses based on adjacent obstacles.
- [ ] **Destructible Terrain:** Skills/items that can destroy 'obstacle' tiles.
- [ ] **Free Actions:** Non-TU actions like changing unit facing (if mechanics require).
- [ ] **Multi-Level Maps:** Support for 2-story buildings/verticality.
- [ ] **Mage Elemental Combos:** 
    - [ ] **Vaporize:** Fire + Ice = Explosion.
    - [ ] **Freeze:** 2x Chill = Stun.
- [ ] **Icons:** Icons for abilities, and other UI elements

## 🐞 Completed / Fixed
- [x] **AI Ignoring Level Requirements:** Fixed in `enemy_ai.ts`.
- [x] **3D Grid Interaction:** Thinner tiles and Z-depth adjustment for better click detection.
