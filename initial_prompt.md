# XCom Fantasy Roguelike Game Concept

This document outlines the core concept for a turn-based tactical roguelike game inspired by XCOM, set in a fantasy world. The goal is to create a playable prototype that focuses on deep character progression and tactical combat mechanics, with UI/graphics being text-based and mobile-friendly initially.

## Core Gameplay Loop
1.  **Exploration:** Navigate small levels (approx. 4 rooms).
2.  **Combat:** Engage in turn-based tactical battles against enemies using the XCom "timeunit" system adapted for fantasy combat.
3.  **Progression:** Defeat enemies/complete levels to gain experience, level up, and acquire skills/attributes.

## Units & Characters
*   **Initial Unit Count:** Start with 1 unit, expandable up to 4 units.
*   **Classes (Choose 1):**
    *   **Fighter:** Melee combat specialist.
    *   **Mage:** Ranged magical damage dealer.
    *   **Rogue:** Stealth/utility and single-target burst damage.
    *   **Enchanter:** Support, focused on healing and defensive buffs (shielding).
*   **Basic Skills (All Units):**
    *   `Melee Attack`: Standard physical attack.
    *   `Move`: Movement action within the tactical grid.
    *   `Defensive Stance`/`Take Cover`: Reduces incoming damage or improves defense for a turn.

## Progression System
*   **Level Up Rewards (Per Level):**
    *   1 Active Skill Point (to learn/upgrade a class skill).
    *   1 Passive Skill Point (to invest in the passive tree).
    *   5 Attribute Points (e.g., Strength, Intelligence, Constitution - similar to Diablo).
*   **Skills:** Must be cooldown-based (no complex resource management for now).
    *   **Class Skills:** At least 4 unique skills per class.
    *   **Passive Tree:** A synergy system where passive points unlock bonuses that interact with active skills or combat outcomes.

## Enemy System
*   Enemies must use the *exact same* skill and progression system as player units (cooldown-based abilities).
*   Enemy types should be varied to provide tactical challenges.

## Loot & Equipment
*   **Loot Structure:** Old-school roguelike style.
    *   Weapon(s) (Multiple slots possible, e.g., primary/secondary).
    *   Armor Slot (1 slot).
    *   Ring Slots (2 slots).
    *   Footwear Slot (1 slot).

## Technical Constraints & Goals
*   **UI/Graphics:** Text-based output is acceptable for the prototype; must be **mobile-friendly**. The combat view should simulate a simple 3D grid with colored blocks, allowing touch selection for movement and actions.
*   **Time System:** XCom timeunit system adapted to fantasy combat.
*   **Goal:** Create a fully playable game loop, iterating from basic mechanics to complex systems (enemies, loot, progression).