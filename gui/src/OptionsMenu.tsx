import React from 'react';
import './OptionsMenu.css';

interface OptionsMenuProps {
    settings: {
        sound: boolean;
        music: boolean;
        quality: 'low' | 'high';
    };
    onUpdate: (key: string, value: any) => void;
    onBack: () => void;
}

const OptionsMenu: React.FC<OptionsMenuProps> = ({ settings, onUpdate, onBack }) => {
    return (
        <div className="options-menu">
            <div className="menu-header">
                <h1>SYSTEM OPTIONS</h1>
                <p className="subtitle">HARDWARE CALIBRATION</p>
            </div>

            <div className="options-list">
                <div className="option-row">
                    <span className="label">MASTER AUDIO</span>
                    <button 
                        className={`toggle-btn ${settings.sound ? 'on' : 'off'}`}
                        onClick={() => onUpdate('sound', !settings.sound)}
                    >
                        {settings.sound ? 'ENABLED' : 'DISABLED'}
                    </button>
                </div>

                <div className="option-row">
                    <span className="label">SYNTH MUSIC</span>
                    <button 
                        className={`toggle-btn ${settings.music ? 'on' : 'off'}`}
                        onClick={() => onUpdate('music', !settings.music)}
                    >
                        {settings.music ? 'ENABLED' : 'DISABLED'}
                    </button>
                </div>

                <div className="option-row">
                    <span className="label">VIDEO RENDERING</span>
                    <div className="choice-group">
                        <button 
                            className={settings.quality === 'low' ? 'active' : ''} 
                            onClick={() => onUpdate('quality', 'low')}
                        >
                            LOW
                        </button>
                        <button 
                            className={settings.quality === 'high' ? 'active' : ''} 
                            onClick={() => onUpdate('quality', 'high')}
                        >
                            ULTRA
                        </button>
                    </div>
                </div>
            </div>

            <button className="menu-btn back" onClick={onBack}>
                RETURN TO MENU
            </button>
        </div>
    );
};

export default OptionsMenu;
