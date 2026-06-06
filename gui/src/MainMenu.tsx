import React from 'react';
import './MainMenu.css';

interface MainMenuProps {
    onNewGame: () => void;
    onResume: () => void;
    onOptions: () => void;
    hasSave: boolean;
}

const MainMenu: React.FC<MainMenuProps> = ({ onNewGame, onResume, onOptions, hasSave }) => {
    return (
        <div className="main-menu">
            <div className="menu-header">
                <h1>AAPEP'S ARENA</h1>
                <p className="subtitle">ROGUE-LIKE TACTICS</p>
            </div>

            <div className="menu-buttons">
                <button className="menu-btn primary" onClick={onNewGame}>
                    NEW EXPEDITION
                </button>
                
                {hasSave && (
                    <button className="menu-btn secondary" onClick={onResume}>
                        RESUME MISSION
                    </button>
                )}

                <button className="menu-btn tertiary" onClick={onOptions}>
                    SYSTEM OPTIONS
                </button>

                <button className="menu-btn exit" onClick={() => window.close()}>
                    EXIT GAME
                </button>
            </div>

            <div className="menu-footer">
                <p>PROTOTYPE ALPHA v0.2</p>
            </div>
        </div>
    );
};

export default MainMenu;
