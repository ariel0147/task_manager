import React, { useState, useReducer, useEffect, useRef } from 'react';
import { TaskReducer, getInitialState } from './task-manager/TaskReducer.jsx';
import TaskManager from './task-manager/TaskManager.jsx';
import { playSound } from './utils/sounds.js';
import './index.css';

export default function AppLayout() {
    const [categories, dispatch] = useReducer(TaskReducer, getInitialState());
    const [activeCategory, setActiveCategory] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // הגדרות עיצוב וקול
    const [theme, setTheme] = useState(localStorage.getItem('appTheme') || 'theme-default');
    const [soundEnabled, setSoundEnabled] = useState(localStorage.getItem('appSound') !== 'off');

    // הוספה מהירה (FAB)
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [quickTaskText, setQuickTaskText] = useState('');
    const [quickTaskCat, setQuickTaskCat] = useState('');
    const [quickTaskDate, setQuickTaskDate] = useState('');

    const fileInputRef = useRef(null);
    const currentStreak = localStorage.getItem('streakCount') || 0;

    // החלת ערכת נושא
    useEffect(() => {
        document.documentElement.className = theme;
        localStorage.setItem('appTheme', theme);
    }, [theme]);

    const toggleSound = () => {
        const newVal = !soundEnabled;
        setSoundEnabled(newVal);
        localStorage.setItem('appSound', newVal ? 'on' : 'off');
    };

    const handleQuickAdd = () => {
        if (!quickTaskText.trim() || !quickTaskCat) return;
        dispatch({
            type: 'ADD_TASK',
            payload: { categoryId: quickTaskCat, text: quickTaskText, dueDate: quickTaskDate }
        });
        setQuickTaskText('');
        setQuickTaskDate('');
        setIsModalOpen(false);
        playSound('pop');
        if (navigator.vibrate) navigator.vibrate(50);
    };

    const handleExport = () => {
        const data = localStorage.getItem('myTasksData');
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'my_tasks_backup.json'; a.click();
    };

    const handleImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                if (Array.isArray(parsed)) {
                    dispatch({ type: 'IMPORT_DATA', payload: parsed });
                    playSound('success');
                }
            } catch (err) {
                alert('קובץ גיבוי לא תקין');
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="app-layout">
            {/* רקע צורות זכוכית מרחפות */}
            <div className="glass-orbs-container">
                <div className="orb orb-1"></div>
                <div className="orb orb-2"></div>
                <div className="orb orb-3"></div>
            </div>

            {/* רקע מחשיך לסרגל צד */}
            {isSidebarOpen && (
                <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>
            )}

            {/* סרגל צד */}
            <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <h2>התפריט שלי</h2>
                    <button className="btn-close-sidebar" onClick={() => setIsSidebarOpen(false)}>✕</button>
                </div>

                <ul className="sidebar-menu">
                    <li onClick={() => { setActiveCategory({ id: 'FOCUS', title: 'הפוקוס שלי' }); setIsSidebarOpen(false); setSearchQuery(''); }} className="focus-item">
                        🎯 הפוקוס שלי (משימות פתוחות)
                    </li>
                    <li onClick={() => { setActiveCategory(null); setIsSidebarOpen(false); setSearchQuery(''); }}>
                        🏠 מסך הבית (גריד פתקים)
                    </li>
                    {categories.map(cat => (
                        <li key={cat.id} onClick={() => { setActiveCategory(cat); setIsSidebarOpen(false); setSearchQuery(''); }}>
                            <span className="cat-color-dot" style={{background: cat.accentColor}}></span>
                            {cat.title}
                        </li>
                    ))}
                </ul>

                <div className="sidebar-settings">
                    <h4>ערכות נושא וסאונד</h4>
                    <div className="theme-switcher">
                        <button className="theme-btn default" onClick={() => setTheme('theme-default')} title="כחול עתידני"></button>
                        <button className="theme-btn matrix" onClick={() => setTheme('theme-matrix')} title="ירוק מטריקס"></button>
                        <button className="theme-btn cyberpunk" onClick={() => setTheme('theme-cyberpunk')} title="סייברפאנק"></button>
                        <button className="action-btn" style={{marginLeft: 'auto'}} onClick={toggleSound} title="הפעל/כבה צלילים">
                            {soundEnabled ? '🔊' : '🔇'}
                        </button>
                    </div>
                    <h4>גיבוי נתונים</h4>
                    <div className="backup-actions">
                        <button className="action-btn btn-save" onClick={handleExport}>📥 ייצוא</button>
                        <button className="action-btn btn-edit" onClick={() => fileInputRef.current.click()}>📤 ייבוא</button>
                        <input type="file" ref={fileInputRef} style={{display: 'none'}} accept=".json" onChange={handleImport} />
                    </div>
                </div>
            </aside>

            <div className="main-content">
                <header className="topbar">
                    <button className="hamburger-btn" onClick={() => setIsSidebarOpen(true)}>☰</button>
                    <div className="greeting-text">
                        שלום אריאל 👋
                        <span className="streak-badge" title="רצף יומי">🔥 {currentStreak}</span>
                    </div>
                    <div className="search-container">
                        <input
                            type="text"
                            className="search-input"
                            placeholder="חיפוש משימה..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <span className="search-icon">🔍</span>
                    </div>
                </header>

                <main className="content-area">
                    <TaskManager
                        categories={categories}
                        dispatch={dispatch}
                        activeCategory={activeCategory}
                        setActiveCategory={setActiveCategory}
                        searchQuery={searchQuery}
                    />
                </main>
            </div>

            {/* כפתור הוספה מהירה */}
            <button className="fab-btn" onClick={() => { setIsModalOpen(true); playSound('pop'); if(navigator.vibrate) navigator.vibrate(30); }}>+</button>

            {/* חלונית הוספה מהירה */}
            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3>הוספה מהירה</h3>
                        <select value={quickTaskCat} onChange={e => setQuickTaskCat(e.target.value)} className="modal-input">
                            <option value="" disabled>בחר מרחב...</option>
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.title}</option>
                            ))}
                        </select>
                        <input
                            value={quickTaskText}
                            onChange={e => setQuickTaskText(e.target.value)}
                            placeholder="מה צריך לעשות?"
                            className="modal-input"
                            autoFocus
                        />
                        <input
                            type="date"
                            value={quickTaskDate}
                            onChange={e => setQuickTaskDate(e.target.value)}
                            className="modal-input"
                        />
                        <button className="neon-btn-primary w-full" onClick={handleQuickAdd}>שמור משימה</button>
                    </div>
                </div>
            )}
        </div>
    );
}