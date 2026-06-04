import { useState, useEffect } from 'react'
import './App.css'
import TacticalScene from './TacticalScene'
import ProgressionPanel from './ProgressionPanel'
import { generateBasicMap } from './core/map_generator'
import { initializeCombat, nextTurn, CombatState as CombatStateType } from './core/game_manager'
import { Unit, CLASS_TEMPLATES, fighterSkills, mageSkills, assassinSkills, enchanterSkills, basicMeleeAttack } from './core/game_models'
import { handlePlayerAction } from './core/combat_engine'

function App() {
  const [combatState, setCombatState] = useState<CombatStateType | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null)
  const [isProgressionOpen, setIsProgressionOpen] = useState(false)

  useEffect(() => {
    // Initial Setup
    const map = generateBasicMap(8, 8);
    
    const createUnit = (id: string, name: string, charClass: any, skills: any, x: number, y: number): Unit => {
      const template = CLASS_TEMPLATES[charClass];
      return {
        id,
        name,
        charClass,
        maxHp: template.maxHp!,
        currentHp: template.maxHp!,
        maxMp: template.maxMp!,
        currentMp: template.maxMp!,
        level: 1,
        xp: 0,
        stats: { ...template.stats! } as any,
        points: { active: 0, passive: 2, attribute: 5 },
        moveRange: template.moveRange!,
        currentX: x,
        currentY: y,
        learnedSkills: [basicMeleeAttack, ...skills],
        activePassives: [],
        statusEffects: [],
        equipment: { weapon: null, armor: null, rings: [null, null], footwear: null }
      };
    };

    const hero = createUnit('player_01', 'Grom', 'Fighter', fighterSkills, 0, 0);
    const enemy = createUnit('enemy_01', 'Shadow Mage', 'Mage', mageSkills, 5, 5);

    const initialState = initializeCombat([hero], [enemy], map);
    setCombatState(initialState);
    setLogs(["Welcome to XCom Fantasy!", "Defeat the Shadow Mage."]);
  }, [])

  const handleTileClick = (x: number, y: number) => {
    if (!combatState || combatState.isBattleOver || isProgressionOpen) return;

    const currentUnit = combatState.turnOrder[state_index(combatState)];
    const isPlayer = combatState.playerUnits.includes(currentUnit);

    if (!isPlayer) return;

    let action: any;
    if (selectedSkillId) {
      const targetUnit = [...combatState.playerUnits, ...combatState.enemyUnits].find(u => u.currentX === x && u.currentY === y);
      action = { type: 'skill', skillId: selectedSkillId, target: targetUnit || { x, y } };
    } else {
      action = { type: 'move', target: { x, y } };
    }

    const result = handlePlayerAction(currentUnit, combatState.map, action);
    
    setLogs(prev => [...prev, `[PLAYER] ${result.message}`]);

    if (result.success) {
      setSelectedSkillId(null);
      let currentState = { ...combatState };
      const { state: nextState, messages } = nextTurn(currentState);
      setCombatState({ ...nextState });
      setLogs(prev => [...prev, ...messages]);
    }
  };

  const state_index = (state: CombatStateType) => state.currentTurnIndex;

  const handleUnitUpdate = (updatedUnit: Unit) => {
    if (!combatState) return;
    const newPlayerUnits = combatState.playerUnits.map(u => u.id === updatedUnit.id ? updatedUnit : u);
    const newTurnOrder = combatState.turnOrder.map(u => u.id === updatedUnit.id ? updatedUnit : u);
    setCombatState({ ...combatState, playerUnits: newPlayerUnits, turnOrder: newTurnOrder });
  };

  const currentUnit = combatState?.turnOrder[combatState.currentTurnIndex];
  const isPlayerTurn = combatState && currentUnit && combatState.playerUnits.includes(currentUnit);
  const heroUnit = combatState?.playerUnits[0];

  return (
    <div className="app-container">
      <div className="ui-overlay top">
        <div className="status-panel">
          {currentUnit && (
            <>
              <h3 style={{ color: isPlayerTurn ? '#00f2ff' : '#ff4444' }}>
                {currentUnit.name}'s Turn {isPlayerTurn ? '(YOU)' : '(AI)'}
              </h3>
              <div className="unit-meta">
                <span className="class-tag">{currentUnit.charClass}</span>
                <span className="level-tag">Lvl {currentUnit.level}</span>
              </div>
              <div className="stat-bars">
                <div className="bar-container">
                  <div className="bar hp" style={{ width: `${(currentUnit.currentHp / currentUnit.maxHp) * 100}%` }}></div>
                  <span>HP: {currentUnit.currentHp}/{currentUnit.maxHp}</span>
                </div>
                {currentUnit.maxMp > 0 && (
                  <div className="bar-container">
                    <div className="bar mp" style={{ width: `${(currentUnit.currentMp / currentUnit.maxMp) * 100}%` }}></div>
                    <span>MP: {currentUnit.currentMp}/{currentUnit.maxMp}</span>
                  </div>
                )}
              </div>
              {currentUnit.statusEffects.length > 0 && (
                <div className="status-container">
                    {currentUnit.statusEffects.map(s => (
                        <span key={s.id} className={`status-badge ${s.type}`}>{s.name} ({s.duration})</span>
                    ))}
                </div>
              )}
              {selectedSkillId && <p className="targeting-mode">Targeting: {currentUnit.learnedSkills.find(s => s.id === selectedSkillId)?.name}</p>}
            </>
          )}
        </div>
      </div>

      <div className="viewport">
        {combatState && (
          <TacticalScene 
            map={combatState.map} 
            playerUnits={combatState.playerUnits}
            enemyUnits={combatState.enemyUnits}
            onTileClick={handleTileClick} 
          />
        )}
      </div>

      {isProgressionOpen && heroUnit && (
        <ProgressionPanel 
            unit={heroUnit} 
            onUpdate={handleUnitUpdate} 
            onClose={() => setIsProgressionOpen(false)} 
        />
      )}

      <div className="ui-overlay bottom">
        <div className="log-panel">
          {logs.slice(-5).map((log, i) => (
            <div key={i} className="log-entry">{log}</div>
          ))}
        </div>
        
        {!combatState?.isBattleOver && (
          <div className="action-panel">
            {isPlayerTurn && currentUnit.learnedSkills.map(skill => {
              const isLocked = currentUnit.level < skill.unlockLevel;
              return (
                <button 
                  key={skill.id}
                  className={`${selectedSkillId === skill.id ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                  disabled={isLocked || skill.currentCooldown > 0 || (skill.costType === 'mp' && currentUnit.currentMp < skill.baseCost)}
                  onClick={() => setSelectedSkillId(selectedSkillId === skill.id ? null : skill.id)}
                  title={isLocked ? `Unlocks at Lvl ${skill.unlockLevel}` : skill.description}
                >
                  {isLocked ? '???' : `${skill.name} ${skill.currentCooldown > 0 ? `(${skill.currentCooldown})` : ''}`}
                </button>
              );
            })}
            {isPlayerTurn && (
              <button onClick={() => {
                if (combatState) {
                  setSelectedSkillId(null);
                  const { state: nextState, messages } = nextTurn({ ...combatState });
                  setCombatState({ ...nextState });
                  setLogs(prev => [...prev, ...messages]);
                }
              }}>Wait</button>
            )}
            <button className="prog-toggle-btn" onClick={() => setIsProgressionOpen(true)}>Character</button>
          </div>
        )}

        {combatState?.isBattleOver && (
          <div className="game-over-panel">
            <h2>{combatState.victory ? "VICTORY!" : "DEFEAT"}</h2>
            <button onClick={() => window.location.reload()}>Restart</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
