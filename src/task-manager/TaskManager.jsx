import React, { useState, useRef } from 'react';

const triggerVibrate = (pattern) => {
    if (navigator.vibrate) navigator.vibrate(pattern);
};

const getDueDateClass = (dateString) => {
    if (!dateString) return '';
    const today = new Date(); today.setHours(0,0,0,0);
    const due = new Date(dateString); due.setHours(0,0,0,0);
    if (due < today) return 'text-overdue';
    if (due.getTime() === today.getTime()) return 'text-today';
    return 'text-future';
};

const PALETTE = ['#00e5ff', '#ff00ff', '#00ff88', '#ff1744', '#ffb300', '#b026ff', '#39ff14', '#ff3366', '#00ffff', '#fdfd96'];

const CategoryCard = ({ cat, setActiveCategory, dispatch }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(cat.title);
    const [editColor, setEditColor] = useState(cat.accentColor || '#00e5ff');

    const handleSave = (e) => {
        e.stopPropagation();
        if (editTitle.trim()) dispatch({ type: 'EDIT_CATEGORY', payload: { categoryId: cat.id, title: editTitle, color: editColor } });
        setIsEditing(false);
        triggerVibrate(30);
    };

    const totalTasks = cat.tasks.length;
    const completedTasks = cat.tasks.filter(t => t.isCompleted).length;
    const isAllDone = totalTasks > 0 && totalTasks === completedTasks;

    return (
        <div className={`note-card gpu-accel ${isAllDone ? 'all-done-glow' : ''}`} style={{'--card-accent': cat.accentColor || 'var(--primary)'}} onClick={() => !isEditing && setActiveCategory(cat)}>
            <div className="note-header">
                {isEditing ? (
                    <input className="edit-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} onClick={e => e.stopPropagation()} autoFocus />
                ) : <h3 className={isAllDone ? 'text-strike-light' : ''}>{cat.title}</h3>}

                <div className="note-actions">
                    {isEditing ? <button className="icon-btn btn-save" onClick={handleSave}>✔</button> :
                        <>
                            <button className="icon-btn btn-edit" onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}>✎</button>
                            <button className="icon-btn btn-del" onClick={(e) => { e.stopPropagation(); dispatch({ type: 'DELETE_CATEGORY', payload: { categoryId: cat.id } }); triggerVibrate([50, 50]); }}>✖</button>
                        </>}
                </div>
            </div>
            {isEditing && (
                <div className="color-picker" onClick={e => e.stopPropagation()}>
                    {PALETTE.map(c => <span key={c} className={`color-dot ${editColor === c ? 'selected' : ''}`} style={{background: c}} onClick={() => setEditColor(c)}></span>)}
                </div>
            )}
            <div className="note-meta">
                <div className="progress-bar">
                    <div className="progress-fill" style={{ background: cat.accentColor, width: `${totalTasks ? (completedTasks / totalTasks) * 100 : 0}%` }}></div>
                </div>
                <span>{isAllDone ? '🏆 הכל הושלם!' : `${completedTasks} / ${totalTasks} הושלמו`}</span>
            </div>
        </div>
    );
};

const TaskRow = ({ task, categoryId, catTitle, dispatch, accentColor }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(task.text);
    const [editDate, setEditDate] = useState(task.dueDate || '');
    const [editPriority, setEditPriority] = useState(task.priority || false);

    // Swipe State
    const [swipeOffset, setSwipeOffset] = useState(0);
    const touchStartX = useRef(null);
    const touchStartY = useRef(null);

    const toggleTask = () => {
        dispatch({ type: 'TOGGLE_TASK', payload: { categoryId, taskId: task.id }});
        triggerVibrate(40);
    };

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e) => {
        if (!touchStartX.current) return;
        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const diffX = currentX - touchStartX.current;
        const diffY = currentY - touchStartY.current;

        // אם הגלילה היא יותר למטה/למעלה מאשר לצדדים - זה גלילת מסך ולא סווייפ
        if (Math.abs(diffX) > Math.abs(diffY)) {
            setSwipeOffset(diffX);
        }
    };

    const handleTouchEnd = () => {
        if (swipeOffset > 90) { // סווייפ ימינה - סימון בוצע/לא בוצע
            toggleTask();
        } else if (swipeOffset < -90) { // סווייפ שמאלה - מחיקה
            dispatch({ type: 'DELETE_TASK', payload: { categoryId, taskId: task.id }});
            triggerVibrate([50, 30, 50]);
        }
        setSwipeOffset(0);
        touchStartX.current = null;
        touchStartY.current = null;
    };

    return (
        <li className={`swipe-container smooth-pop ${task.isCompleted ? 'completed-row' : ''} ${task.priority && !task.isCompleted ? 'priority-glow' : ''}`} style={{'--row-accent': accentColor || 'var(--primary)'}}>

            {/* רקע שמופיע בזמן סווייפ */}
            <div className="swipe-background" style={{ opacity: Math.abs(swipeOffset) / 100 }}>
                <div className="swipe-action left" style={{ opacity: swipeOffset < 0 ? 1 : 0 }}>🗑️ מחיקה</div>
                <div className="swipe-action right" style={{ opacity: swipeOffset > 0 ? 1 : 0 }}>{task.isCompleted ? '❌ בטל' : '✔️ סמן'}</div>
            </div>

            {/* השורה הקדמית של המשימה */}
            <div
                className="swipe-foreground task-row"
                style={{ transform: `translate3d(${swipeOffset}px, 0, 0)`, transition: swipeOffset === 0 ? 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'none' }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                <label className="custom-checkbox hide-on-mobile">
                    <input type="checkbox" checked={task.isCompleted} onChange={toggleTask} />
                    <span className="checkmark"></span>
                </label>
                <div className="task-text-container">
                    {isEditing ? (
                        <div className="edit-task-box">
                            <input className="edit-input flex-1" value={editText} onChange={(e) => setEditText(e.target.value)} autoFocus />
                            <input type="date" className="edit-input" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
                            <button className={`icon-btn ${editPriority ? 'active-priority' : ''}`} onClick={() => {setEditPriority(!editPriority); triggerVibrate(30);}}>🔥</button>
                        </div>
                    ) : (
                        <div style={{display: 'flex', flexDirection: 'column'}}>
                            <span className={task.isCompleted ? 'text-done' : 'text-pending'}>
                                {task.priority && !task.isCompleted && <span title="דחוף!" style={{marginRight:'5px'}}>🔥</span>}
                                {task.text}
                            </span>
                            {!task.isCompleted && task.dueDate && <span className={`due-date ${getDueDateClass(task.dueDate)}`}>📅 {new Date(task.dueDate).toLocaleDateString('he-IL')}</span>}
                        </div>
                    )}
                    {catTitle && <span className="task-badge" style={{color: accentColor, background: `${accentColor}22`}}>{catTitle}</span>}
                </div>
                <div className="task-actions-row">
                    {isEditing ? (
                        <button className="action-btn btn-save" onClick={() => { if(editText.trim()) dispatch({ type: 'EDIT_TASK', payload: { categoryId, taskId: task.id, text: editText, dueDate: editDate, priority: editPriority } }); setIsEditing(false); triggerVibrate(30); }}>שמור</button>
                    ) : <button className="action-btn btn-edit" onClick={() => { setIsEditing(true); triggerVibrate(20); }}>ערוך</button>}
                    {/* כפתור מחיקה נשאר גלוי תמיד בנוסף לסווייפ לגישה נוחה */}
                    <button className="action-btn btn-del hide-on-mobile" onClick={() => {dispatch({ type: 'DELETE_TASK', payload: { categoryId, taskId: task.id }}); triggerVibrate([50, 50]);}}>מחק</button>
                </div>
            </div>
        </li>
    );
};

export default function TaskManager({ categories, dispatch, activeCategory, setActiveCategory, searchQuery }) {
    const [newCatTitle, setNewCatTitle] = useState('');
    const [newTaskText, setNewTaskText] = useState('');
    const [newTaskDate, setNewTaskDate] = useState('');
    const [isPriority, setIsPriority] = useState(false);
    const [isAnimatingBtn, setIsAnimatingBtn] = useState(false);

    if (searchQuery.trim() !== '') {
        const searchResults = categories.flatMap(cat =>
            cat.tasks.filter(t => t.text.toLowerCase().includes(searchQuery.toLowerCase()))
                .map(t => ({ ...t, categoryId: cat.id, catTitle: cat.title, accentColor: cat.accentColor }))
        );
        return (
            <div className="fullscreen-view fade-in-gpu">
                <h2 className="category-title-large">🔍 תוצאות חיפוש</h2>
                <ul className="tasks-list">
                    {searchResults.length === 0 ? <p className="text-gray text-center">לא נמצאו משימות.</p> : searchResults.map(task => (
                        <TaskRow key={task.id} task={task} categoryId={task.categoryId} catTitle={task.catTitle} dispatch={dispatch} accentColor={task.accentColor} />
                    ))}
                </ul>
            </div>
        );
    }

    if (!activeCategory) {
        return (
            <div className="grid-view fade-in-gpu">
                <div className="input-glow-box gpu-accel">
                    <input value={newCatTitle} onChange={e => setNewCatTitle(e.target.value)} placeholder="שם למרחב חדש..." />
                    <button className={`neon-btn-primary ${isAnimatingBtn ? 'pop-anim' : ''}`} onClick={() => {
                        if(newCatTitle.trim()) {
                            setIsAnimatingBtn(true); setTimeout(() => setIsAnimatingBtn(false), 300);
                            dispatch({ type: 'ADD_CATEGORY', payload: {title: newCatTitle} });
                            setNewCatTitle(''); triggerVibrate(50);
                        }
                    }}>יצירה</button>
                </div>
                <div className="notes-grid">
                    {categories.map(cat => <CategoryCard key={cat.id} cat={cat} setActiveCategory={setActiveCategory} dispatch={dispatch} />)}
                </div>
            </div>
        );
    }

    if (activeCategory.id === 'FOCUS') {
        const openTasks = categories.flatMap(cat => cat.tasks.filter(t => !t.isCompleted).map(t => ({ ...t, categoryId: cat.id, catTitle: cat.title, accentColor: cat.accentColor })));
        openTasks.sort((a, b) => (b.priority === a.priority) ? 0 : b.priority ? 1 : -1);

        return (
            <div className="fullscreen-view slide-up-gpu">
                <button className="btn-back" onClick={() => { setActiveCategory(null); triggerVibrate(20); }}>➔ חזור</button>
                <h2 className="category-title-large text-focus">משימות פתוחות להיום</h2>
                <ul className="tasks-list">
                    {openTasks.length === 0 ? <p className="text-center text-gray">הכל נקי! אין משימות פתוחות.</p> : openTasks.map(task => (
                        <TaskRow key={task.id} task={task} categoryId={task.categoryId} catTitle={task.catTitle} dispatch={dispatch} accentColor={task.accentColor} />
                    ))}
                </ul>
            </div>
        );
    }

    const currentCat = categories.find(c => c.id === activeCategory.id);
    if (!currentCat) { setActiveCategory(null); return null; }

    return (
        <div className="fullscreen-view slide-up-gpu">
            <button className="btn-back" onClick={() => { setActiveCategory(null); triggerVibrate(20); }}>➔ חזור למרחבים</button>
            <h2 className="category-title-large" style={{color: currentCat.accentColor, textShadow: `0 0 15px ${currentCat.accentColor}66`}}>{currentCat.title}</h2>
            <div className="input-glow-box add-task-expanded gpu-accel">
                <input value={newTaskText} onChange={e => setNewTaskText(e.target.value)} placeholder="משימה חדשה..." className="flex-1" />
                <button className={`icon-btn priority-toggle ${isPriority ? 'active-priority' : ''}`} onClick={() => {setIsPriority(!isPriority); triggerVibrate(20);}} title="סמן כדחוף">🔥</button>
                <input type="date" value={newTaskDate} onChange={e => setNewTaskDate(e.target.value)} className="date-input" />
                <button className={`neon-btn-primary ${isAnimatingBtn ? 'pop-anim' : ''}`} onClick={() => {
                    if(newTaskText.trim()) {
                        setIsAnimatingBtn(true); setTimeout(() => setIsAnimatingBtn(false), 300);
                        dispatch({ type: 'ADD_TASK', payload: { categoryId: currentCat.id, text: newTaskText, dueDate: newTaskDate, priority: isPriority } });
                        setNewTaskText(''); setNewTaskDate(''); setIsPriority(false); triggerVibrate([30, 30]);
                    }
                }}>הוסף</button>
            </div>
            <ul className="tasks-list">
                {currentCat.tasks.map(task => <TaskRow key={task.id} task={task} categoryId={currentCat.id} dispatch={dispatch} accentColor={currentCat.accentColor} />)}
            </ul>
        </div>
    );
}