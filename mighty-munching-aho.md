# Mighty Munching Aho Development Plan

This document outlines a multi-phase development roadmap for the game, structured to ensure foundational mechanics are solid before adding complexity and polish. Each phase builds directly upon the successful completion of the previous one.

## 🎯 Goal
To develop a fully playable, turn-based RPG with mobile touch interaction simulating exploration, combat, progression, and content generation.

---

### Phase 0: Foundation & Structure (Data Modeling)
**Objective:** Establish the core data structures that will underpin all game mechanics. No gameplay logic is implemented yet; this phase is purely about defining the schema.

**Actionable Tasks:**
1.  Define `Unit` Data Model: Must include base stats (HP, Attack, Defense), level, current XP, and a reference to its Class/Race.
2.  Define `Skill` Data Model: Must include name, description, cost (MP/Energy), cooldown, target type (self/enemy/area), and the core effect logic signature.
3.  Define `Item` Data Model: Must handle equipment slots, item type (consumable/equipment/material), and associated stats/effects.
4.  Define `Map`/`Grid` Structure: Establish coordinates system, tile types (walkable, obstacle, encounter trigger), and map boundaries.

---

### Phase 1: Core Combat Loop (MVP)
**Objective:** Implement the bare minimum functional combat system on a grid, simulating the core turn-based interaction flow. This must feel like it's ready for mobile input mapping.

**Actionable Tasks:**
1.  Implement Grid Movement Logic: Allow units to move from point A to adjacent valid point B within movement range.
2.  Implement Basic Attack Action: Implement a simple, single-target attack calculation (Damage = Attacker.Attack - Target.Defense) that consumes no resources initially.
3.  Implement Turn State Management: Define clear states (PlayerTurn -> EnemyTurn -> EndTurn).
4.  Simulate Mobile Input Flow: Create placeholder functions/interfaces for "Tap to Move" and "Tap Skill Icon," ensuring the logic path is ready even if the UI isn't built.

---

### Phase 2: Progression & Depth
**Objective:** Introduce systems that allow characters to grow, specialize, and become more complex than their base stats suggest.

**Actionable Tasks:**
1.  Implement Leveling System: Define XP curve calculation and logic for awarding levels upon reaching thresholds.
2.  Implement Skill Point Allocation: Create a UI/logic flow allowing players to spend earned points on specific skills or passive nodes.
3.  Develop Passive Tree Mechanics: Model the branching skill tree structure, defining prerequisites between nodes (e.g., must have 1 point in 'Strength' before unlocking 'Power Strike').
4.  Integrate Class Specialization Logic: Write logic that modifies base stats and grants unique starting skills/passives based on the selected class (e.g., Warrior vs. Mage).

---

### Phase 3: Content Generation
**Objective:** Populate the world with dynamic elements, making combat encounters feel less arbitrary and more engaging.

**Actionable Tasks:**
1.  Implement Loot Generation System: Create a pool of potential loot items based on enemy/area difficulty and attach them to an encounter result.
2.  Develop Enemy AI (Basic): Implement state machine for enemies: Patrol -> Detect Player -> Engage Combat. Enemies must use skills from their defined skill set, mimicking player logic.
3.  Implement Map Generation Algorithm: Create a procedural generation function that generates valid, traversable "small level" maps adhering to the grid structure and ensuring at least one clear path between start/end points.

---

### Phase 4: Polish & Playability (Finalization)
**Objective:** Tie all systems together into a cohesive, polished player experience suitable for mobile deployment.

**Actionable Tasks:**
1.  Refine Mobile UI/UX Flow: Finalize the visual feedback loop for movement, combat actions, and menu navigation to feel intuitive on touch devices.
2.  Implement Full Game Loop Orchestration: Create the master sequence: `Explore Map -> Trigger Encounter (Combat) -> Resolve Combat -> Handle Rewards (Loot/XP) -> Check Level Up Status`.
3.  Polish Skill Usage & Feedback: Add visual flair, sound cues (placeholder), and clear feedback for successful skill usage, cooldowns, and critical hits across all systems.

---
**Next Step:** After writing this plan to the file, I will execute `ExitPlanMode` to finalize it as requested.