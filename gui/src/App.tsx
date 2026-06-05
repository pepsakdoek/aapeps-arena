import { useState, useEffect, useCallback } from 'react'
import './App.css'
import TacticalScene from './TacticalScene'
import ProgressionPanel from './ProgressionPanel'
import { generateBasicMap } from './core/map_generator'
import { initializeCombat, nextTurn } from './core/game_manager'
import type { CombatState as CombatStateType } from './core/game_manager'
import type { Unit, Skill } from './core/game_models'
import { CLASS_TEMPLATES, fighterSkills, mageSkills, assassinSkills, enchanterSkills, basicMeleeAttack } from './core/game_models'
import { handlePlayerAction } from './core/combat_engine'

type ActionMode = 'IDLE' | 'MOVE' | 'SKILL' | 'CONFIRM_MOVE';

function App() {
  const [combatState, setCombatState] = useState<CombatStateType | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [actionMode, setActionMode] = useState<ActionMode>('IDLE')
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null)
  const [pendingMoveCoords, setPendingMoveCoords] = useState<{x: number, y: number} | null>(null)
  const [isProgressionOpen, setIsProgressionOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    // Define spawn points
    const spawnPoints = [{x: 1, y: 1}, {x: 6, y: 6}];
    const map = generateBasicMap(8, 8, spawnPoints);
    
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
        totalTU: 2,
        currentTU: 2,
        currentX: x,
        currentY: y,
        learnedSkills: [basicMeleeAttack, ...skills],
        activePassives: [],
        statusEffects: [],
        equipment: { weapon: null, armor: null, rings: [null, null], footwear: null }
      };
    };

    const hero = createUnit('player_01', 'Grom', 'Fighter', fighterSkills, 1, 1);
    const enemy = createUnit('enemy_01', 'Shadow Mage', 'Mage', mageSkills, 6, 6);

    const initialState = initializeCombat([hero], [enemy], map);
    setCombatState(initialState);
    setLogs(["Welcome to XCom Fantasy!", "Select an action below."]);
  }, [])

  const processTurns = useCallback(async (state: CombatStateType) => {
    if (state.isBattleOver || isProcessing) return;
    
    setIsProcessing(true);
    let currentState = { ...state };

    while (!currentState.isBattleOver) {
        const currentUnit = currentState.turnOrder[currentState.currentTurnIndex];
        const isPlayer = currentState.playerUnits.some(p => p.id === currentUnit.id);

        if (isPlayer && currentUnit.currentHp > 0) break;

        const result = nextTurn(currentState);
        currentState = { ...result.state };
        
        await new Promise(r => setTimeout(r, 800));
        setCombatState({ ...currentState });
        setLogs(prev => [...prev, ...result.messages]);
    }

    setIsProcessing(false);
  }, [isProcessing]);

  useEffect(() => {
    if (combatState && !combatState.isBattleOver && !isProcessing) {
        const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
        const isPlayer = combatState.playerUnits.some(p => p.id === currentUnit.id);
        if (!isPlayer || currentUnit.currentHp <= 0) {
            processTurns(combatState);
        }
    }
  }, [combatState, isProcessing, processTurns]);

  const handleTileClick = useCallback(async (x: number, y: number) => {
    if (!combatState || combatState.isBattleOver || isProgressionOpen || isProcessing) return;

    if (actionMode === 'MOVE' || actionMode === 'CONFIRM_MOVE') {
        const tile = combatState.map.tiles.find(t => t.x === x && t.y === y);
        // Allow move selection to ANY tile on the grid
        if (tile) {
            setPendingMoveCoords({x, y});
            setActionMode('CONFIRM_MOVE');
        }
        return;
    }

    if (actionMode === 'SKILL' && selectedSkillId) {
      const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
      const targetUnit = [...combatState.playerUnits, ...combatState.enemyUnits].find(u => u.currentX === x && u.currentY === y);
      const action = { type: 'skill', skillId: selectedSkillId, target: targetUnit || { x, y } };
      
      const result = handlePlayerAction(currentUnit, combatState.map, action);
      executeActionSuccess(result, currentUnit);
    }
  }, [combatState, actionMode, selectedSkillId, isProgressionOpen, isProcessing]);

  const confirmMove = () => {
    if (!combatState || !pendingMoveCoords) return;
    const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
    const action = { type: 'move', target: pendingMoveCoords };
    const result = handlePlayerAction(currentUnit, combatState.map, action);
    executeActionSuccess(result, currentUnit);
  };

  const executeActionSuccess = (result: any, currentUnit: Unit) => {
    if (!combatState) return;
    setLogs(prev => [...prev, `[PLAYER] ${result.message}`]);

    if (result.success) {
      setActionMode('IDLE');
      setSelectedSkillId(null);
      setPendingMoveCoords(null);
      
      const updatedPlayerUnits = combatState.playerUnits.map(u => ({ ...u }));
      const updatedEnemyUnits = combatState.enemyUnits.map(u => ({ ...u }));
      const newState = { 
        ...combatState, 
        playerUnits: updatedPlayerUnits, 
        enemyUnits: updatedEnemyUnits,
        turnOrder: combatState.turnOrder.map(u => {
            const found = [...updatedPlayerUnits, ...updatedEnemyUnits].find(nu => nu.id === u.id);
            return found || { ...u };
        })
      };

      if (currentUnit.currentTU <= 0) {
          setLogs(prev => [...prev, `${currentUnit.name} is out of TUs. Ending turn.`]);
          const turnResult = nextTurn(newState);
          setCombatState({ ...turnResult.state });
          setLogs(prev => [...prev, ...turnResult.messages]);
      } else {
          setCombatState(newState);
      }
    } else {
        setCombatState({ ...combatState });
    }
  };

  const endTurn = () => {
    if (!combatState || isProcessing) return;
    setActionMode('IDLE');
    setSelectedSkillId(null);
    setPendingMoveCoords(null);
    
    const clonedState = {
        ...combatState,
        playerUnits: combatState.playerUnits.map(u => ({ ...u })),
        enemyUnits: combatState.enemyUnits.map(u => ({ ...u })),
        turnOrder: combatState.turnOrder.map(u => ({ ...u }))
    };

    const result = nextTurn(clonedState);
    setCombatState({ ...result.state });
    setLogs(prev => [...prev, ...result.messages]);
  };

  const handleUnitUpdate = (updatedUnit: Unit) => {
    if (!combatState) return;
    const newPlayerUnits = combatState.playerUnits.map(u => u.id === updatedUnit.id ? updatedUnit : u);
    const newTurnOrder = combatState.turnOrder.map(u => u.id === updatedUnit.id ? updatedUnit : u);
    setCombatState({ ...combatState, playerUnits: newPlayerUnits, turnOrder: newTurnOrder });
  };

  const currentUnit = combatState?.turnOrder[combatState.currentTurnIndex];
  const isPlayerTurn = combatState && currentUnit && combatState.playerUnits.some(p => p.id === currentUnit.id);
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
                  <div className="bar hp" style={{ width: `${(currentUnit.currentHp / (currentUnit.maxHp || 1)) * 100}%` }}></div>
                  <span>HP: {currentUnit.currentHp}/{currentUnit.maxHp}</span>
                </div>
                {currentUnit.maxMp > 0 && (
                  <div className="bar-container">
                    <div className="bar mp" style={{ width: `${(currentUnit.currentMp / (currentUnit.maxMp || 1)) * 100}%` }}></div>
                    <span>MP: {currentUnit.currentMp}/{currentUnit.maxMp}</span>
                  </div>
                )}
                <div className="tu-container">
                    <span className="tu-label">TU:</span>
                    {Array.from({ length: currentUnit.totalTU }).map((_, i) => (
                        <div key={i} className={`tu-pip ${i < currentUnit.currentTU ? 'filled' : ''}`}></div>
                    ))}
                </div>
              </div>
              {currentUnit.statusEffects.length > 0 && (
                <div className="status-container">
                    {currentUnit.statusEffects.map(s => (
                        <span key={s.id} className={`status-badge ${s.type}`}>{s.name} ({s.duration})</span>
                    ))}
                </div>
              )}
              {actionMode !== 'IDLE' && (
                <p className="targeting-mode">
                    {actionMode === 'MOVE' ? 'Select Destination' : 
                     actionMode === 'CONFIRM_MOVE' ? 'Confirm Destination?' :
                     `Targeting: ${currentUnit.learnedSkills.find(s => s.id === selectedSkillId)?.name}`}
                </p>
              )}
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
            currentUnit={combatState.turnOrder[combatState.currentTurnIndex]}
            actionMode={actionMode === 'CONFIRM_MOVE' ? 'MOVE' : actionMode}
            selectedSkillId={selectedSkillId}
            pendingMoveCoords={pendingMoveCoords}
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
            {isPlayerTurn && !isProcessing && (
                <>
                    {actionMode === 'CONFIRM_MOVE' ? (
                        <button className="confirm-btn active" onClick={confirmMove}>Confirm Move</button>
                    ) : (
                        <button 
                            className={actionMode === 'MOVE' ? 'active' : ''}
                            onClick={() => setActionMode(actionMode === 'MOVE' ? 'IDLE' : 'MOVE')}
                        >
                            Move
                        </button>
                    )}
                    {currentUnit.learnedSkills.map(skill => {
                        const isLocked = currentUnit.level < skill.unlockLevel;
                        return (
                            <button 
                            key={skill.id}
                            className={`${(actionMode === 'SKILL' && selectedSkillId === skill.id) ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                            disabled={isLocked || skill.currentCooldown > 0 || (skill.costType === 'mp' && currentUnit.currentMp < skill.baseCost)}
                            onClick={() => {
                                if (actionMode === 'SKILL' && selectedSkillId === skill.id) {
                                    setActionMode('IDLE');
                                    setSelectedSkillId(null);
                                } else {
                                    setActionMode('SKILL');
                                    setSelectedSkillId(skill.id);
                                    setPendingMoveCoords(null);
                                }
                            }}
                            title={isLocked ? `Unlocks at Lvl ${skill.unlockLevel}` : skill.description}
                            >
                            {isLocked ? '???' : `${skill.name} ${skill.currentCooldown > 0 ? `(${skill.currentCooldown})` : ''}`}
                            </button>
                        );
                    })}
                </>
            )}
            <button 
                disabled={isProcessing}
                onClick={endTurn}
            >
                {isPlayerTurn ? "End Turn" : "Wait for AI..."}
            </button>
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
